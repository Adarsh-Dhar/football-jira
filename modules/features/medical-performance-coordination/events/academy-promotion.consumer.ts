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

const CONSUMER = "medical-performance-coordination";

/**
 * academy.player.promoted -> request a medical assessment.
 * Only the player id and promotion date cross the boundary;
 * no medical detail is exchanged in either direction.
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

    const promotedOn = (payload.promotedAt ?? event.occurredAt)
      .slice(0, 10);

    await db.query(
      `INSERT INTO medp_clearance_requests
         (club_id, subject_id, request_type, requested_on, status)
       VALUES ($1, $2, 'promotion_medical', $3::date, 'requested')`,
      [event.clubId, playerId, promotedOn],
    );
  };
}
