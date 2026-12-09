import type { SqlClient } from "../database/database.types.ts";
import type { AuthPrincipal } from "../middleware/authenticate.ts";

export interface PlayerScope {
  /** When set, only players linked to this guardian are visible. */
  guardianId?: string;
  /**
   * When set, only players on these teams are visible (coach
   * scoping). An empty array means the coach has no current
   * team assignments and sees no players.
   */
  teamIds?: string[];
}

/**
 * Resolves which players a principal may list:
 * - Guardian principals (guardianId claim) see only their
 *   linked children.
 * - Principals matching an active academy_coaches row see
 *   only players on teams they are currently assigned to.
 * - Everyone else is staff and sees the whole club (route
 *   permissions already gated access).
 */
export async function resolvePlayerScope(
  db: SqlClient,
  clubId: string,
  principal: AuthPrincipal,
): Promise<PlayerScope> {
  if (principal.guardianId) {
    return { guardianId: principal.guardianId };
  }

  if (!principal.userId) {
    return {};
  }

  const coachResult = await db.query<{ id: string }>(
    `SELECT id FROM academy_coaches
     WHERE club_id = $1 AND user_id = $2 AND status = 'active'
     LIMIT 1`,
    [clubId, principal.userId],
  );

  const coach = coachResult.rows[0];
  if (!coach) {
    return {};
  }

  const teamsResult = await db.query<{ team_id: string }>(
    `SELECT team_id FROM coach_team_assignments
     WHERE club_id = $1 AND coach_id = $2 AND ended_at IS NULL`,
    [clubId, coach.id],
  );

  return { teamIds: teamsResult.rows.map((row) => row.team_id) };
}
