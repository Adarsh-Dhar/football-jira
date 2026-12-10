import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { PerfEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { registerWorkloadAlertHandler } from "./handlers/workload-alert.handler.ts";
import type { PerfDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the module audit handler, the workload-alert ->
 * squad-selection advisory handler, plus any in-process
 * consumers. Cross-module reactions (squad selection,
 * notifications) consume perf.* events from their own
 * outbox drains - this runtime only needs the module-local
 * handlers.
 */
export function createPerfSportsScienceEventRuntime(db: SqlClient): {
  bus: PerfEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (event: PerfDomainEvent) => Promise<void>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO perf_audit_logs
           (club_id, actor_id, action, resource_type,
            resource_id, metadata)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          entry.clubId,
          entry.actorId ?? null,
          `event:${entry.eventName}`,
          entry.aggregateType,
          entry.aggregateId,
          JSON.stringify({
            eventId: entry.eventId,
            occurredAt: entry.occurredAt,
            correlationId: entry.correlationId,
          }),
        ],
      );
    },
  });

  registerWorkloadAlertHandler(registry, db);

  const dispatcher = new EventDispatcher(registry);
  const bus = new PerfEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `perf-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
  };
}
