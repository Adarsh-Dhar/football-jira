import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { CultureEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";
import type { CultureDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the module audit handler plus the foreign-outbox
 * drain for any sibling-module events this module subscribes
 * to in future. Cross-module producers consume culture.* events
 * (including the squadSignals contract) from their own
 * outbox drains.
 */
export function createCultureEventRuntime(db: SqlClient): {
  bus: CultureEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (event: CultureDomainEvent) => Promise<void>;
  drainForeign: () => Promise<{ processed: number; failed: number }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO culture_audit_logs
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

  const dispatcher = new EventDispatcher(registry);
  const bus = new CultureEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `culture-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () => drainForeignOutboxes(db, (event) => dispatcher.dispatch(event)),
  };
}
