import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type {
  AcademyDomainEvent,
  AcademyEventHandler,
} from "../../academy-youth-development/events/index.ts";
import type {
  ConsumedEvent,
  PromotedPayload,
} from "../../squad-player-coordination/events/consumer-helpers.ts";
import { claimEvent } from "../../squad-player-coordination/events/consumer-helpers.ts";

const CONSUMER = "contracts-transfers-registration";

/**
 * academy.player.promoted -> draft a professional contract and
 * open a first-team registration task for the promoted player.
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

    const promotedOn = (payload.promotedAt ?? event.occurredAt)
      .slice(0, 10);

    await db.query(
      `INSERT INTO ctr_contracts
         (club_id, title, player_id, starts_on, status)
       VALUES ($1, $2, $3, $4::date, 'draft')`,
      [
        event.clubId,
        `Professional contract — academy promotion (${payload.targetSquad ?? "first team"})`,
        playerId,
        promotedOn,
      ],
    );

    await db.query(
      `INSERT INTO ctr_registrations
         (club_id, title, player_id, competition, due_on, status)
       VALUES ($1, $2, $3, 'first_team', $4::date, 'pending')`,
      [
        event.clubId,
        `First-team registration — ${playerId}`,
        playerId,
        promotedOn,
      ],
    );
  };
}
