import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName, joinedCompetitionName } from "../utils/joined-names.utils.ts";

export interface EligibilityChecksRow {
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

export interface EligibilityChecksListOptions {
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

export function toEligibilityChecks(row: EligibilityChecksRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    playerId: row.player_id ?? undefined,
    result: row.result ?? undefined,
    status: row.status,
    playerName: joinedPlayerName(row),
    competitionName: joinedCompetitionName(row),
    eligible: row.result === "eligible",
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EligibilityChecks = ReturnType<typeof toEligibilityChecks>;

export class EligibilityChecksRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    result?: string;
  }): Promise<EligibilityChecksRow> {
    const result = await this.db.query<EligibilityChecksRow>(
      `INSERT INTO comp_eligibility_checks
         (club_id, fixture_id, player_id, result)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.result,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create eligibility-checks record");
    }
    return row;
  }

  async findById(
    clubId: string,
    eligibility_checksId: string,
  ): Promise<EligibilityChecksRow | null> {
    const result = await this.db.query<EligibilityChecksRow>(
      `SELECT r.*, p.full_name AS player_name, cp.name AS competition_name FROM comp_eligibility_checks r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = r.club_id AND fx.id = r.fixture_id
           LEFT JOIN fixt_competitions cp
             ON cp.club_id = fx.club_id AND cp.id = fx.competition_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, eligibility_checksId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EligibilityChecksListOptions,
  ): Promise<{ rows: EligibilityChecksRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<EligibilityChecksRow>(
        `SELECT r.*, p.full_name AS player_name, cp.name AS competition_name FROM comp_eligibility_checks r
         LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = r.club_id AND fx.id = r.fixture_id
           LEFT JOIN fixt_competitions cp
             ON cp.club_id = fx.club_id AND cp.id = fx.competition_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_eligibility_checks r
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
    eligibility_checksId: string,
    fields: {
      fixtureId?: string;
      playerId?: string;
      result?: string;
      status?: string;
    },
  ): Promise<EligibilityChecksRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, eligibility_checksId];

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
      return this.findById(clubId, eligibility_checksId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EligibilityChecksRow>(
      `UPDATE comp_eligibility_checks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
