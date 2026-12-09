import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type {
  AcademyDomainEvent,
  AcademyEventHandler,
} from "../../academy-youth-development/events/index.ts";
import { ACADEMY_EVENT_NAMES } from "../../academy-youth-development/events/index.ts";
import {
  claimEvent,
  type ConsumedEvent,
  type PromotedPayload,
} from "./consumer-helpers.ts";

const CONSUMER = "squad-player-coordination";

/**
 * academy.player.promoted -> add the player to the first-team
 * squad and open the onboarding workflow (kit, travel, PR and
 * coaching introductions) as squad_onboarding_tasks.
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

    const promotedOn = (payload.promotedAt ?? event.occurredAt)
      .slice(0, 10);

    // Resolve the target squad: exact name match first, then a
    // squad explicitly typed 'first_team', then the newest active.
    const squads = await db.query<{ id: string }>(
      `SELECT id FROM squad_squads
       WHERE club_id = $1 AND status = 'active'
       ORDER BY created_at DESC`,
      [event.clubId],
    );
    let squadId: string | undefined;
    if (payload.targetSquad) {
      const named = await db.query<{ id: string }>(
        `SELECT id FROM squad_squads
         WHERE club_id = $1 AND name = $2 AND status = 'active'
         LIMIT 1`,
        [event.clubId, payload.targetSquad],
      );
      squadId = named.rows[0]?.id;
    }
    if (!squadId) {
      const typed = await db.query<{ id: string }>(
        `SELECT id FROM squad_squads
         WHERE club_id = $1 AND squad_type = 'first_team'
           AND status = 'active'
         ORDER BY created_at DESC LIMIT 1`,
        [event.clubId],
      );
      squadId = typed.rows[0]?.id ?? squads.rows[0]?.id;
    }
    if (!squadId) return;

    await db.query(
      `INSERT INTO squad_memberships
         (club_id, squad_id, player_id, joined_on)
       VALUES ($1, $2, $3, $4::date)
       ON CONFLICT DO NOTHING`,
      [event.clubId, squadId, playerId, promotedOn],
    );

    const tasks: [string, string][] = [
      ["kit", "Issue first-team kit and equipment"],
      ["travel", "Arrange first-team travel and accommodation"],
      ["player_relations", "Introduce player to PR and media team"],
      ["coaching", "Schedule coaching staff introductions"],
    ];
    for (const [department, title] of tasks) {
      await db.query(
        `INSERT INTO squad_onboarding_tasks
           (club_id, player_id, department, title)
         VALUES ($1, $2, $3, $4)`,
        [event.clubId, playerId, department, title],
      );
    }
  };
}

export const SQUAD_PROMOTION_EVENT =
  ACADEMY_EVENT_NAMES.players.promoted;
