import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { summarizeEligibilitySnapshot } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface SquadSelectionRow {
  id: string;
  club_id: string;
  fixture_id: string;
  player_id: string;
  selection_type: string | null;
  status: string;
  eligibility_snapshot: unknown;
  created_at: string | Date;
  updated_at: string | Date;
  /** Joined display fields - only populated by list/findById. */
  player_name?: string | null;
  fixture_name?: string | null;
}

export interface SquadSelectionListOptions {
  status?: string;
  fixtureId?: string;
  playerId?: string;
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

export function toSquadSelection(row: SquadSelectionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    playerId: row.player_id,
    selectionType: row.selection_type ?? undefined,
    status: row.status,
    playerName: row.player_name ?? undefined,
    fixtureName: row.fixture_name ?? undefined,
    eligibilitySnapshot: row.eligibility_snapshot ?? undefined,
    eligibility: summarizeEligibilitySnapshot(row.eligibility_snapshot),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadSelection = ReturnType<typeof toSquadSelection>;

/**
 * List/detail reads join the player and fixture tables so callers get
 * human-readable names instead of bare foreign keys. Both joins are
 * LEFT JOINs: a selection must still surface even if the referenced
 * player or fixture row is missing.
 */
const SELECTION_SELECT = `
  SELECT s.*,
         p.full_name AS player_name,
         f.opponent || ' · ' || to_char(f.kickoff_at, 'DD Mon YYYY') AS fixture_name
  FROM squad_selections s
  LEFT JOIN squad_players p
    ON p.club_id = s.club_id AND p.id = s.player_id
  LEFT JOIN fixt_fixtures f
    ON f.club_id = s.club_id AND f.id = s.fixture_id`;

export class SquadSelectionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    selectionType?: string;
    status?: string;
    eligibilitySnapshot?: unknown;
  }): Promise<SquadSelectionRow> {
    const result = await this.db.query<SquadSelectionRow>(
      `INSERT INTO squad_selections
         (club_id, fixture_id, player_id, selection_type, status, eligibility_snapshot)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'proposed'), $6)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.selectionType ?? null,
        input.status ?? null,
        input.eligibilitySnapshot ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad selection");
    }
    return row;
  }

  async findById(
    clubId: string,
    selectionId: string,
  ): Promise<SquadSelectionRow | null> {
    const result = await this.db.query<SquadSelectionRow>(
      `${SELECTION_SELECT}
       WHERE s.club_id = $1 AND s.id = $2`,
      [clubId, selectionId],
    );
    return result.rows[0] ?? null;
  }

  async findByFixtureAndPlayer(
    clubId: string,
    fixtureId: string,
    playerId: string,
  ): Promise<SquadSelectionRow | null> {
    const result = await this.db.query<SquadSelectionRow>(
      `SELECT * FROM squad_selections
       WHERE club_id = $1 AND fixture_id = $2 AND player_id = $3
         AND status <> 'rejected'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, fixtureId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadSelectionListOptions,
  ): Promise<{ rows: SquadSelectionRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("s.status = ?", options.status);
    }
    if (options.fixtureId) {
      add("s.fixture_id = ?", options.fixtureId);
    }
    if (options.playerId) {
      add("s.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadSelectionRow>(
        `${SELECTION_SELECT}
         WHERE ${where}
         ORDER BY s.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_selections s
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    selectionId: string,
    fields: {
      selectionType?: string | null;
      status?: string;
      eligibilitySnapshot?: unknown;
    },
  ): Promise<SquadSelectionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, selectionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.selectionType !== undefined) {
      push("selection_type", fields.selectionType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.eligibilitySnapshot !== undefined) {
      push("eligibility_snapshot", fields.eligibilitySnapshot);
    }

    if (sets.length === 0) {
      return this.findById(clubId, selectionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadSelectionRow>(
      `UPDATE squad_selections
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
