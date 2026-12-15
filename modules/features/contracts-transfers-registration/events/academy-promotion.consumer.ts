import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type {
  AcademyDomainEvent,
  AcademyEventHandler,
} from "../../academy-youth-development/events/index.ts";
import type {
  ConsumedEvent,
  PromotedPayload,
} from "../../squad-player-coordination/events/consumer-helpers.ts";
import {
  claimEvent,
  ensureFirstTeamPlayer,
} from "../../squad-player-coordination/events/consumer-helpers.ts";
import { ContractsPromotionService } from "../services/promotion.service.ts";

const CONSUMER = "contracts-transfers-registration";

/**
 * academy.player.promoted -> draft a professional contract and
 * open a first-team registration task via the module's own
 * service.
 */
export function contractsPromotionHandler(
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

    await new ContractsPromotionService(db).applyPromotion({
      clubId: event.clubId,
      playerId,
      targetSquad: payload.targetSquad,
      promotedOn,
    });
  };
}
