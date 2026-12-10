import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { DepartmentEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import type { DepartmentDomainEvent } from "./event.types.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the department audit handler plus any module-local
 * consumers registered here. Cross-module consumers live in
 * their own modules and drain this module's outbox through
 * their foreign-outbox consumers.
 */
export function createDepartmentEventRuntime(db: SqlClient): {
  bus: DepartmentEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (
    event: DepartmentDomainEvent,
  ) => Promise<void>;
  drainForeign: () => Promise<{
    processed: number;
    failed: number;
  }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO dept_audit_logs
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
            correlationId: entry.correlationId,
            occurredAt: entry.occurredAt,
          }),
        ],
      );
    },
  });

  const dispatcher = new EventDispatcher(registry);
  const bus = new DepartmentEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `department-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () => drainForeignOutboxes(db),
  };
}
