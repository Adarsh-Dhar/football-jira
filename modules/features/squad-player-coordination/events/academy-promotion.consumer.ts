import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type {
  AcademyDomainEvent,
  AcademyEventHandler,
} from "../../academy-youth-development/events/index.ts";
import { ACADEMY_EVENT_NAMES } from "../../academy-youth-development/events/index.ts";
import {
  claimEvent,
  ensureFirstTeamPlayer,
  type ConsumedEvent,
  type PromotedPayload,
} from "./consumer-helpers.ts";
import { SquadPromotionService } from "../services/promotion.service.ts";

const CONSUMER = "squad-player-coordination";

/**
 * academy.player.promoted -> squad membership, onboarding
 * workflow and executed downstream actions (PR request, travel
 * booking) via the squad module's own service.
 */
export function squadPromotionHandler(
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

    await new SquadPromotionService(db).applyPromotion({
      clubId: event.clubId,
      playerId,
      targetSquad: payload.targetSquad,
      promotedOn,
    });
  };
}

export const SQUAD_PROMOTION_EVENT =
  ACADEMY_EVENT_NAMES.players.promoted;
