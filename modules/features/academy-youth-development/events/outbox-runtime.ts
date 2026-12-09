import type { SqlClient } from "../database/database.types.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { AcademyEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { registerExternalStatusConsumers } from "./handlers/external-status.consumer.ts";
import { squadPromotionHandler } from "../../squad-player-coordination/events/academy-promotion.consumer.ts";
import { contractsPromotionHandler } from "../../contracts-transfers-registration/events/academy-promotion.consumer.ts";
import { medicalPromotionHandler } from "../../medical-performance-coordination/events/academy-promotion.consumer.ts";
import { ACADEMY_EVENT_NAMES } from "./event-names.ts";

/**
 * Builds the in-process event runtime used by the outbox relay:
 * the academy audit handler plus the cross-module consumers that
 * react to academy.player.promoted (and the reverse-direction
 * status events other modules emit back).
 */
export function createAcademyEventRuntime(db: SqlClient): {
  bus: AcademyEventBus;
  relay: EventOutboxRelay;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO audit_logs
           (club_id, actor_id, actor_type, action, resource_type,
            resource_id, outcome, request_id, metadata)
         VALUES ($1, $2, 'system', $3, $4, $5, 'success', $6, $7::jsonb)`,
        [
          entry.clubId,
          entry.actorId ?? null,
          `event:${entry.eventName}`,
          entry.aggregateType,
          entry.aggregateId,
          entry.correlationId,
          JSON.stringify({
            eventId: entry.eventId,
            occurredAt: entry.occurredAt,
          }),
        ],
      );
    },
  });

  registry.register(
    ACADEMY_EVENT_NAMES.players.promoted,
    squadPromotionHandler(db),
  );
  registry.register(
    ACADEMY_EVENT_NAMES.players.promoted,
    contractsPromotionHandler(db),
  );
  registry.register(
    ACADEMY_EVENT_NAMES.players.promoted,
    medicalPromotionHandler(db),
  );
  registerExternalStatusConsumers(registry, db);

  const dispatcher = new EventDispatcher(registry);
  const bus = new AcademyEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `academy-relay-${process.pid}`,
  );

  return { bus, relay };
}
