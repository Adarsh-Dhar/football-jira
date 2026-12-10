import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { SquadEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { registerExternalStatusConsumers } from "./handlers/external-status.consumer.ts";
import { squadPromotionHandler } from "./academy-promotion.consumer.ts";
import { ACADEMY_EVENT_NAMES } from "../../academy-youth-development/events/index.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";
import type { SquadDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the module audit handler, the academy.player.promoted
 * consumer and the foreign availability consumers
 * (injury / suspension / contracts).
 */
export function createSquadEventRuntime(db: SqlClient): {
  bus: SquadEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (event: SquadDomainEvent) => Promise<void>;
  drainForeign: () => Promise<{ processed: number; failed: number }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO squad_audit_logs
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

  // academy.player.promoted -> squad membership + onboarding
  // workflow (also consumed inside the academy runtime; the
  // processed_events claim keeps whichever runs first safe).
  registry.register(
    ACADEMY_EVENT_NAMES.players.promoted as never,
    squadPromotionHandler(db) as never,
  );

  registerExternalStatusConsumers(registry, db);

  const dispatcher = new EventDispatcher(registry);
  const bus = new SquadEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `squad-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () => drainForeignOutboxes(db, (e) => dispatcher.dispatch(e)),
  };
}
