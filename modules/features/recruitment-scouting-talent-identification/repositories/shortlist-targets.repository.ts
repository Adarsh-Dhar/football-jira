import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ShortlistTargetRow {
  id: string;
  club_id: string;
  shortlist_id: string;
  target_id: string;
  added_by: string | null;
  note: string | null;
  created_at: string | Date;
  // Joined from recruit_targets (+ squad_players for the display name).
  target_title?: string | null;
  player_name?: string | null;
  position?: string | null;
  current_club?: string | null;
  current_league?: string | null;
  nationality?: string | null;
  date_of_birth?: string | Date | null;
  preferred_foot?: string | null;
  height_cm?: number | null;
  target_status?: string | null;
}

export interface ReportForComparisonRow {
  id: string;
  target_id: string;
  author_id: string | null;
  author_name: string | null;
  assignment_id: string | null;
  recommendation: string | null;
  confidence: string | null;
  strengths: string | null;
  weaknesses: string | null;
  summary: string | null;
  submitted_at: string | Date | null;
  first_touch: number | null;
  passing: number | null;
  dribbling: number | null;
  finishing: number | null;
  tactical_understanding: number | null;
  physical: number | null;
  mental: number | null;
  positional_suitability: number | null;
  potential: number | null;
  template_id: string | null;
  template_version: number | null;
  template_position_key: string | null;
  weighted_score: number | string | null;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toShortlistTarget(row: ShortlistTargetRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    shortlistId: row.shortlist_id,
    targetId: row.target_id,
    addedBy: row.added_by ?? undefined,
    note: row.note ?? undefined,
    addedAt: iso(row.created_at),
    name: row.player_name ?? row.target_title ?? undefined,
    position: row.position ?? undefined,
    currentClub: row.current_club ?? undefined,
    currentLeague: row.current_league ?? undefined,
    nationality: row.nationality ?? undefined,
    dateOfBirth: iso(row.date_of_birth) ?? undefined,
    preferredFoot: row.preferred_foot ?? undefined,
    heightCm: row.height_cm ?? undefined,
    stage: row.target_status ?? undefined,
  };
}
export type ShortlistTarget = ReturnType<typeof toShortlistTarget>;

const MEMBER_SELECT = `SELECT st.*, t.title AS target_title,
         p.full_name AS player_name, t.position AS position,
         t.current_club AS current_club, t.current_league AS current_league,
         t.nationality AS nationality, t.date_of_birth AS date_of_birth,
         t.preferred_foot AS preferred_foot, t.height_cm AS height_cm,
         t.status AS target_status
       FROM recruit_shortlist_targets st
       JOIN recruit_targets t
         ON t.club_id = st.club_id AND t.id = st.target_id
       LEFT JOIN squad_players p
         ON p.club_id = t.club_id AND p.id = t.squad_player_id`;

/** Escape LIKE wildcards so an ILIKE filter is an exact, case-insensitive match. */
function exactIlike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export class ShortlistTargetsRepository {
  constructor(private readonly db: SqlClient) {}

  /** Inserts the membership; returns null when the player is already on the shortlist. */
  async add(input: {
    clubId: string;
    shortlistId: string;
    targetId: string;
    addedBy?: string;
    note?: string;
  }): Promise<ShortlistTargetRow | null> {
    const result = await this.db.query<ShortlistTargetRow>(
      `INSERT INTO recruit_shortlist_targets
         (club_id, shortlist_id, target_id, added_by, note)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (shortlist_id, target_id) DO NOTHING
       RETURNING *`,
      [input.clubId, input.shortlistId, input.targetId, input.addedBy ?? null, input.note ?? null],
    );
    return result.rows[0] ?? null;
  }

  async remove(clubId: string, shortlistId: string, targetId: string): Promise<boolean> {
    const result = await this.db.query(
      `DELETE FROM recruit_shortlist_targets
       WHERE club_id = $1 AND shortlist_id = $2 AND target_id = $3
       RETURNING id`,
      [clubId, shortlistId, targetId],
    );
    return (result.rowCount ?? result.rows.length) > 0;
  }

  async findMember(clubId: string, shortlistId: string, targetId: string): Promise<ShortlistTargetRow | null> {
    const result = await this.db.query<ShortlistTargetRow>(
      `${MEMBER_SELECT}
       WHERE st.club_id = $1 AND st.shortlist_id = $2 AND st.target_id = $3`,
      [clubId, shortlistId, targetId],
    );
    return result.rows[0] ?? null;
  }

  async listMembers(
    clubId: string,
    shortlistId: string,
    options: { position?: string } = {},
  ): Promise<ShortlistTargetRow[]> {
    const params: unknown[] = [clubId, shortlistId];
    let where = "st.club_id = $1 AND st.shortlist_id = $2";
    if (options.position) {
      params.push(exactIlike(options.position));
      where += ` AND t.position ILIKE $${params.length}`;
    }
    const result = await this.db.query<ShortlistTargetRow>(
      `${MEMBER_SELECT}
       WHERE ${where}
       ORDER BY st.created_at ASC`,
      params,
    );
    return result.rows;
  }

  /** Member counts for a page of shortlists in one query. */
  async memberCounts(
    clubId: string,
    shortlistIds: readonly string[],
  ): Promise<{ shortlist_id: string; count: string }[]> {
    if (shortlistIds.length === 0) return [];
    const result = await this.db.query<{ shortlist_id: string; count: string }>(
      `SELECT shortlist_id, COUNT(*)::text AS count
       FROM recruit_shortlist_targets
       WHERE club_id = $1 AND shortlist_id = ANY($2::uuid[])
       GROUP BY shortlist_id`,
      [clubId, [...shortlistIds]],
    );
    return result.rows;
  }

  /**
   * Submitted reports for the given players. When `onlyAuthorId` is
   * set the result is limited to that author's own reports (callers
   * without reviewer rights). Drafts are never returned.
   */
  async submittedReports(
    clubId: string,
    targetIds: readonly string[],
    onlyAuthorId?: string,
  ): Promise<ReportForComparisonRow[]> {
    if (targetIds.length === 0) return [];
    const params: unknown[] = [clubId, [...targetIds]];
    let where = `r.club_id = $1 AND r.status = 'submitted' AND r.target_id = ANY($2::uuid[])`;
    if (onlyAuthorId !== undefined) {
      params.push(onlyAuthorId);
      where += ` AND r.author_id = $${params.length}`;
    }
    try {
      const result = await this.db.query<ReportForComparisonRow>(
        `SELECT r.*, s.full_name AS author_name
         FROM recruit_scouting_reports r
         LEFT JOIN recruit_scout_accounts sa
           ON sa.club_id = r.club_id AND sa.user_id = r.author_id
         LEFT JOIN hr_staff s
           ON s.club_id = sa.club_id AND s.id = sa.staff_id
         WHERE ${where}
         ORDER BY r.submitted_at DESC`,
        params,
      );
      return result.rows;
    } catch (error) {
      throw databaseError("Failed to load reports for comparison", error);
    }
  }
}
