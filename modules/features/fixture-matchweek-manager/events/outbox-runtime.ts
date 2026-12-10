import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { FixtureEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import type { FixtureDomainEvent } from "./event.types.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the module audit handler plus any in-process
 * consumers. Cross-module reactions (travel, nutrition,
 * media, kit) consume fixt.* events from their own
 * outbox drains - this runtime only needs the audit mirror.
 */
export function createFixtureMatchweekEventRuntime(db: SqlClient): {
  bus: FixtureEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (event: FixtureDomainEvent) => Promise<void>;
  drainForeign: () => Promise<{ processed: number; failed: number }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO fixt_audit_logs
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
  const bus = new FixtureEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `fixt-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () => drainForeignOutboxes(db),
  };
}
