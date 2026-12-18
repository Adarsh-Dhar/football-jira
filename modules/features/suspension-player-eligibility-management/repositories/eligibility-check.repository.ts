import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName, joinedCompetitionName } from "../utils/joined-names.utils.ts";

export interface EligibilityCheckRow {
  id: string;
  club_id: string;
  fixture_id: string;
  player_id: string;
  result: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  competition_name?: string | null;
}

export interface EligibilityCheckListOptions {
  fixtureId?: string;
  playerId?: string;
  status?: string;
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

export function toEligibilityCheck(row: EligibilityCheckRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    playerId: row.player_id,
    result: row.result ?? undefined,
    status: row.status,
    playerName: joinedPlayerName(row),
    competitionName: joinedCompetitionName(row),
    eligible: row.result === "eligible",
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EligibilityCheck = ReturnType<typeof toEligibilityCheck>;

export class EligibilityCheckRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    result?: string;
    status?: string;
  }): Promise<EligibilityCheckRow> {
    const result = await this.db.query<EligibilityCheckRow>(
      `INSERT INTO elig_eligibility_checks
         (club_id, fixture_id, player_id, result, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'eligible'))
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.result ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create eligibility check");
    }
    return row;
  }

  async findById(
    clubId: string,
    checkId: string,
  ): Promise<EligibilityCheckRow | null> {
    const result = await this.db.query<EligibilityCheckRow>(
      `SELECT e.*, p.full_name AS player_name, cp.name AS competition_name FROM elig_eligibility_checks e
       LEFT JOIN squad_players p
             ON p.club_id = e.club_id AND p.id = e.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = e.club_id AND fx.id = e.fixture_id
           LEFT JOIN fixt_competitions cp
             ON cp.club_id = fx.club_id AND cp.id = fx.competition_id
       WHERE e.club_id = $1 AND e.id = $2`,
      [clubId, checkId],
    );
    return result.rows[0] ?? null;
  }

  async findLatestForFixtureAndPlayer(
    clubId: string,
    fixtureId: string,
    playerId: string,
  ): Promise<EligibilityCheckRow | null> {
    const result = await this.db.query<EligibilityCheckRow>(
      `SELECT * FROM elig_eligibility_checks
       WHERE club_id = $1 AND fixture_id = $2
         AND player_id = $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, fixtureId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EligibilityCheckListOptions,
  ): Promise<{ rows: EligibilityCheckRow[]; total: number }> {
    const conditions = ["e.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fixtureId) {
      add("e.fixture_id = ?", options.fixtureId);
    }
    if (options.playerId) {
      add("e.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("e.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<EligibilityCheckRow>(
        `SELECT e.*, p.full_name AS player_name, cp.name AS competition_name FROM elig_eligibility_checks e
         LEFT JOIN squad_players p
             ON p.club_id = e.club_id AND p.id = e.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = e.club_id AND fx.id = e.fixture_id
           LEFT JOIN fixt_competitions cp
             ON cp.club_id = fx.club_id AND cp.id = fx.competition_id
         WHERE ${where}
         ORDER BY e.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_eligibility_checks e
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
    checkId: string,
    fields: {
      fixtureId?: string;
      playerId?: string;
      result?: string | null;
      status?: string;
    },
  ): Promise<EligibilityCheckRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, checkId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.result !== undefined) {
      push("result", fields.result);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, checkId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<EligibilityCheckRow>(
      `UPDATE elig_eligibility_checks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
