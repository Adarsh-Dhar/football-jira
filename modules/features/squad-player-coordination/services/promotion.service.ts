import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";

export interface PromotionApplication {
  clubId: string;
  playerId: string;
  targetSquad?: string;
  promotedOn: string; // YYYY-MM-DD
}

/**
 * Applies an academy.player.promoted event inside the squad
 * module: squad membership, the onboarding workflow, and the
 * executed downstream actions (PR announcement request and
 * travel booking request).
 */
export class SquadPromotionService {
  constructor(private readonly db: SqlClient) {}

  private async resolveSquadId(
    clubId: string,
    targetSquad?: string,
  ): Promise<string> {
    if (targetSquad) {
      const named = await this.db.query<{ id: string }>(
        `SELECT id FROM squad_squads
         WHERE club_id = $1 AND name = $2 AND status = 'active'
         LIMIT 1`,
        [clubId, targetSquad],
      );
      if (named.rows[0]) return named.rows[0].id;
    }

    const typed = await this.db.query<{ id: string }>(
      `SELECT id FROM squad_squads
       WHERE club_id = $1 AND squad_type = 'first_team'
         AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`,
      [clubId],
    );
    if (typed.rows[0]) return typed.rows[0].id;

    const newest = await this.db.query<{ id: string }>(
      `SELECT id FROM squad_squads
       WHERE club_id = $1 AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`,
      [clubId],
    );
    if (newest.rows[0]) return newest.rows[0].id;

    // Fail loudly: the relay marks the event failed and retries
    // rather than silently dropping the promotion.
    throw new Error(
      `No active squad found for club ${clubId} ` +
        `(target: ${targetSquad ?? "any"})`,
    );
  }

  async applyPromotion(input: PromotionApplication): Promise<void> {
    const squadId = await this.resolveSquadId(
      input.clubId,
      input.targetSquad,
    );

    await this.db.query(
      `INSERT INTO squad_memberships
         (club_id, squad_id, player_id, joined_on)
       VALUES ($1, $2, $3, $4::date)
       ON CONFLICT DO NOTHING`,
      [input.clubId, squadId, input.playerId, input.promotedOn],
    );

    const tasks: [string, string][] = [
      ["kit", "Issue first-team kit and equipment"],
      ["travel", "Arrange first-team travel and accommodation"],
      ["player_relations", "Introduce player to PR and media team"],
      ["coaching", "Schedule coaching staff introductions"],
    ];
    for (const [department, title] of tasks) {
      await this.db.query(
        `INSERT INTO squad_onboarding_tasks
           (club_id, player_id, department, title)
         VALUES ($1, $2, $3, $4)`,
        [input.clubId, input.playerId, department, title],
      );
    }

    // Executed onboarding actions (best-effort: a failure here
    // must not roll back the membership, but is logged).
    await this.requestPrAnnouncement(input).catch((error) =>
      console.error("PR announcement request failed:", error),
    );
    await this.requestTravelBooking(input).catch((error) =>
      console.error("Travel booking request failed:", error),
    );
  }

  /** PR announcement -> media module media request. */
  private async requestPrAnnouncement(
    input: PromotionApplication,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO media_media_requests
         (club_id, title, requested_by)
       VALUES ($1, $2, 'academy-youth-development')`,
      [
        input.clubId,
        `PR announcement: academy player ${input.playerId} promoted to ${input.targetSquad ?? "first team"}`,
      ],
    );
  }

  /** Travel booking -> travel module trip + booking request. */
  private async requestTravelBooking(
    input: PromotionApplication,
  ): Promise<void> {
    const trip = await this.db.query<{ id: string }>(
      `INSERT INTO logi_trips
         (club_id, title, trip_type, departs_at, status)
       VALUES ($1, $2, 'player', $3::timestamptz, 'planning')
       RETURNING id`,
      [
        input.clubId,
        `First-team travel — player ${input.playerId}`,
        `${input.promotedOn}T00:00:00Z`,
      ],
    );
    const tripId = trip.rows[0]?.id;
    if (!tripId) return;
    await this.db.query(
      `INSERT INTO logi_bookings
         (club_id, trip_id, booking_type, status)
       VALUES ($1, $2, 'travel', 'requested')`,
      [input.clubId, tripId],
    );
  }
}
