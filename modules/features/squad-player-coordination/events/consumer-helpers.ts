import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";

export interface PromotedPayload {
  playerId: string;
  transitionId?: string;
  pathwayId?: string | null;
  targetSquad?: string;
  targetStageId?: string;
  promotedAt?: string;
}

export interface ConsumedEvent {
  eventId: string;
  clubId: string;
  payload: PromotedPayload;
}

/**
 * Cross-module consumer idempotency: each consumer claims
 * (consumer, event_id) in the shared processed_events table.
 * A duplicate delivery returns false and the handler must skip.
 */
export async function claimEvent(
  db: SqlClient,
  consumer: string,
  event: ConsumedEvent,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO processed_events (consumer, event_id, club_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (consumer, event_id) DO NOTHING
     RETURNING id`,
    [consumer, event.eventId, event.clubId],
  );
  return Boolean(result.rows[0]);
}
