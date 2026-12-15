import type { SqlClient } from "../../../academy-youth-development/database/database.types.ts";
import type {
  AcademyDomainEvent,
  AcademyEventHandler,
} from "../../../academy-youth-development/events/index.ts";
import type {
  ConsumedEvent,
  PromotedPayload,
} from "../../../squad-player-coordination/events/consumer-helpers.ts";
import {
  claimEvent,
  ensureFirstTeamPlayer,
} from "../../../squad-player-coordination/events/consumer-helpers.ts";
import { MedicalPromotionService } from "../../services/promotion.service.ts";

const CONSUMER = "medical-performance-coordination";

/**
 * academy.player.promoted -> request a medical assessment via
 * the module's own service. Only the player id and promotion
 * date cross the boundary; no medical detail is exchanged.
 */
export function medicalPromotionHandler(
  db: SqlClient,
): AcademyEventHandler {
  return async (event: AcademyDomainEvent) => {
    const consumed = event as unknown as ConsumedEvent;
    const payload = (event.payload ?? {}) as PromotedPayload;
    const playerId = payload.playerId ?? event.aggregateId;
    if (!playerId) return;

    if (!(await claimEvent(db, CONSUMER, consumed))) return;

    await ensureFirstTeamPlayer(db, event.clubId, playerId);

    const promotedOn = (payload.promotedAt ?? event.occurredAt)
      .slice(0, 10);

    await new MedicalPromotionService(db).applyPromotion({
      clubId: event.clubId,
      playerId,
      promotedOn,
    });
  };
}
