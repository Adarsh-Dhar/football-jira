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

/**
 * Promotion consumers run in parallel and several write tables
 * whose player_id FK points at squad_players (ctr_contracts,
 * ctr_registrations, elig_suspensions, injury_injuries, medp_*).
 * The academy player id becomes the first-team squad_players id on
 * promotion, so every consumer ensures that identity row exists
 * before writing. INSERT ... SELECT is a no-op when the academy
 * row is missing (the downstream FK then fails loudly) and
 * ON CONFLICT keeps concurrent consumers safe.
 */
export async function ensureFirstTeamPlayer(
  db: SqlClient,
  clubId: string,
  playerId: string,
): Promise<void> {
  await db.query(
    `INSERT INTO squad_players
       (id, club_id, full_name, date_of_birth, status)
     SELECT ap.id, ap.club_id,
            ap.first_name || ' ' || ap.last_name,
            ap.date_of_birth, 'active'
     FROM academy_players ap
     WHERE ap.club_id = $1 AND ap.id = $2
     ON CONFLICT (id) DO NOTHING`,
    [clubId, playerId],
  );
}
