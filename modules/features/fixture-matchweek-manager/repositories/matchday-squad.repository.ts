import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { summarizeEligibilitySnapshot } from "../../../shared/eligibility/matchday-eligibility.ts";
import { joinedFixtureName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface MatchdaySquadRow {
  id: string;
  club_id: string;
  fixture_id: string;
  player_id: string;
  role: string | null;
  status: string;
  /**
   * Explicit matchday classification (starter | substitute |
   * reserve | excluded). Nullable only for rows written before
   * migration 015; matchdaySquadClassification() derives the
   * equivalent value for those.
   */
  classification: string | null;
  approval_status: string;
  reviewed_by: string | null;
  reviewed_at: string | Date | null;
  review_notes: string | null;
  eligibility_snapshot: unknown;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface MatchdaySquadListOptions {
  status?: string;
  classification?: string;
  approvalStatus?: string;
  fixtureId?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

/**
 * The explicit matchday classification for a squad row. Rows
 * predating migration 015 have classification NULL; derive the
 * same value the backfill used (status + role).
 */
export function matchdaySquadClassification(
  row: Pick<MatchdaySquadRow, "status" | "role" | "classification">,
): "starter" | "substitute" | "reserve" | "excluded" {
  if (row.classification) {
    return row.classification as
      | "starter"
      | "substitute"
      | "reserve"
      | "excluded";
  }
  if (row.status === "excluded") return "excluded";
  if (row.status === "bench") return "reserve";
  return row.role ? "starter" : "substitute";
}

export function toMatchdaySquad(row: MatchdaySquadRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    fixtureName: joinedFixtureName(row),
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    role: row.role ?? undefined,
    status: row.status,
    classification: matchdaySquadClassification(row),
    approvalStatus: row.approval_status,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewedAt: iso(row.reviewed_at) ?? undefined,
    reviewNotes: row.review_notes ?? undefined,
    eligibilitySnapshot: row.eligibility_snapshot ?? undefined,
    eligibility: summarizeEligibilitySnapshot(row.eligibility_snapshot),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchdaySquad = ReturnType<typeof toMatchdaySquad>;

export class MatchdaySquadRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    role?: string;
    status?: string;
    classification?: string;
    eligibilitySnapshot?: unknown;
  }): Promise<MatchdaySquadRow> {
    const result = await this.db.query<MatchdaySquadRow>(
      `INSERT INTO fixt_matchday_squads
         (club_id, fixture_id, player_id, role, status, classification, eligibility_snapshot)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'selected'), COALESCE($6, 'substitute'), $7)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.role ?? null,
        input.status ?? null,
        input.classification ?? null,
        input.eligibilitySnapshot ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchday squad selection");
    }
    return row;
  }

  async findById(
    clubId: string,
    selectionId: string,
  ): Promise<MatchdaySquadRow | null> {
    const result = await this.db.query<MatchdaySquadRow>(
      `SELECT s.*, p.full_name AS player_name, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM fixt_matchday_squads s
       LEFT JOIN squad_players p
             ON p.club_id = s.club_id AND p.id = s.player_id
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = s.club_id AND fx.id = s.fixture_id
       WHERE s.club_id = $1 AND s.id = $2`,
      [clubId, selectionId],
    );
    return result.rows[0] ?? null;
  }

  async findByFixtureAndPlayer(
    clubId: string,
    fixtureId: string,
    playerId: string,
  ): Promise<MatchdaySquadRow | null> {
    const result = await this.db.query<MatchdaySquadRow>(
      `SELECT * FROM fixt_matchday_squads
       WHERE club_id = $1 AND fixture_id = $2 AND player_id = $3
       LIMIT 1`,
      [clubId, fixtureId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchdaySquadListOptions,
  ): Promise<{ rows: MatchdaySquadRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("s.status = ?", options.status);
    }
    if (options.classification) {
      add("s.classification = ?", options.classification);
    }
    if (options.approvalStatus) {
      add("s.approval_status = ?", options.approvalStatus);
    }
    if (options.fixtureId) {
      add("s.fixture_id = ?", options.fixtureId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchdaySquadRow>(
        `SELECT s.*, p.full_name AS player_name, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM fixt_matchday_squads s
         LEFT JOIN squad_players p
               ON p.club_id = s.club_id AND p.id = s.player_id
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = s.club_id AND fx.id = s.fixture_id
         WHERE ${where}
         ORDER BY s.created_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_matchday_squads s
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /** Every squad row for one fixture - used by team-sheet finalisation. */
  async listByFixture(
    clubId: string,
    fixtureId: string,
  ): Promise<MatchdaySquadRow[]> {
    const result = await this.db.query<MatchdaySquadRow>(
      `SELECT s.* FROM fixt_matchday_squads s
       WHERE s.club_id = $1 AND s.fixture_id = $2
       ORDER BY s.created_at
       LIMIT $3 OFFSET $4`,
      [clubId, fixtureId, 1000, 0],
    );
    return result.rows;
  }

  async update(
    clubId: string,
    selectionId: string,
    fields: {
      role?: string | null;
      status?: string;
      classification?: string;
      approvalStatus?: string;
      reviewedBy?: string | null;
      reviewedAt?: string | null;
      reviewNotes?: string | null;
      eligibilitySnapshot?: unknown;
    },
  ): Promise<MatchdaySquadRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, selectionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.role !== undefined) {
      push("role", fields.role);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.classification !== undefined) {
      push("classification", fields.classification);
    }
    if (fields.approvalStatus !== undefined) {
      push("approval_status", fields.approvalStatus);
    }
    if (fields.reviewedBy !== undefined) {
      push("reviewed_by", fields.reviewedBy);
    }
    if (fields.reviewedAt !== undefined) {
      push("reviewed_at", fields.reviewedAt);
    }
    if (fields.reviewNotes !== undefined) {
      push("review_notes", fields.reviewNotes);
    }
    if (fields.eligibilitySnapshot !== undefined) {
      push("eligibility_snapshot", fields.eligibilitySnapshot);
    }

    if (sets.length === 0) {
      return this.findById(clubId, selectionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchdaySquadRow>(
      `UPDATE fixt_matchday_squads
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
