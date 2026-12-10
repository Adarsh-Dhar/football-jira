import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { TactEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { registerFixtureEventReactions } from "./handlers/foreign-events.handler.ts";
import type { TactDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the module audit handler, fixture-event reactions
 * and any in-process consumers. Cross-module producers
 * consume tact.* events from their own outbox drains.
 */
export function createTactEventRuntime(db: SqlClient): {
  bus: TactEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (event: TactDomainEvent) => Promise<void>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO tact_audit_logs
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

  registerFixtureEventReactions(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO tact_audit_logs
           (club_id, actor_id, action, resource_type,
            resource_id, metadata)
         VALUES ($1, NULL, $2, $3, $4, $5::jsonb)`,
        [
          entry.clubId,
          `foreign:${entry.eventName}`,
          entry.aggregateType,
          entry.aggregateId,
          JSON.stringify({
            eventId: entry.eventId,
            occurredAt: entry.occurredAt,
            correlationId: entry.correlationId,
            note: entry.note,
          }),
        ],
      );
    },
  });

  const dispatcher = new EventDispatcher(registry);
  const bus = new TactEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `tact-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
  };
}
