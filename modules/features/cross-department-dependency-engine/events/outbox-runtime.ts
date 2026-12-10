import type { SqlClient } from "../database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { DependencyEngineEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";
import type { DependencyEngineDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the dependency-engine audit handler records every
 * domain event into dep_audit_logs. Cross-module consumers
 * can be registered on the returned registry/bus by the
 * composition root.
 */
export function createDependencyEngineEventRuntime(db: SqlClient): {
  bus: DependencyEngineEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (
    event: DependencyEngineDomainEvent,
  ) => Promise<void>;
  drainForeign: () => Promise<{ processed: number; failed: number }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO dep_audit_logs
           (club_id, actor_id, action, resource_type, resource_id, metadata)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          entry.clubId,
          entry.actorId ?? null,
          `event:${entry.eventName}`,
          entry.aggregateType,
          entry.aggregateId,
          JSON.stringify({
            eventId: entry.eventId,
            correlationId: entry.correlationId,
            occurredAt: entry.occurredAt,
          }),
        ],
      );
    },
  });

  const dispatcher = new EventDispatcher(registry);
  const bus = new DependencyEngineEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `dependency-engine-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () =>
      drainForeignOutboxes(db, (e) => dispatcher.dispatch(e)),
  };
}
