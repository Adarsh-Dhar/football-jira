import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName, joinedTestName } from "../utils/joined-names.utils.ts";

export interface FitnessResultRow {
  id: string;
  club_id: string;
  test_id: string;
  player_id: string;
  result_value: string | number | null;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
  test_name: string | null;
}

export interface FitnessResultListOptions {
  testId?: string;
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

function toNumber(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toFitnessResult(row: FitnessResultRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    testId: row.test_id,
    testName: joinedTestName(row),
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    resultValue: toNumber(row.result_value) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FitnessResult = ReturnType<typeof toFitnessResult>;

export class FitnessResultRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    testId: string;
    playerId: string;
    resultValue?: number;
  }): Promise<FitnessResultRow> {
    const result = await this.db.query<FitnessResultRow>(
      `INSERT INTO perf_fitness_results
         (club_id, test_id, player_id, result_value)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.testId,
        input.playerId,
        input.resultValue ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fitness result");
    }
    return row;
  }

  async findById(
    clubId: string,
    resultId: string,
  ): Promise<FitnessResultRow | null> {
    const result = await this.db.query<FitnessResultRow>(
      `SELECT r.*, p.full_name AS player_name, ft.test_name AS test_name
       FROM perf_fitness_results r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       LEFT JOIN perf_fitness_tests ft
             ON ft.club_id = r.club_id AND ft.id = r.test_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, resultId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FitnessResultListOptions,
  ): Promise<{ rows: FitnessResultRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.testId) {
      add("r.test_id = ?", options.testId);
    }
    if (options.playerId) {
      add("r.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FitnessResultRow>(
        `SELECT r.*, p.full_name AS player_name, ft.test_name AS test_name
         FROM perf_fitness_results r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         LEFT JOIN perf_fitness_tests ft
               ON ft.club_id = r.club_id AND ft.id = r.test_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_fitness_results r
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
    resultId: string,
    fields: {
      testId?: string;
      playerId?: string;
      resultValue?: number | null;
    },
  ): Promise<FitnessResultRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, resultId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.testId !== undefined) {
      push("test_id", fields.testId);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.resultValue !== undefined) {
      push("result_value", fields.resultValue);
    }

    if (sets.length === 0) {
      return this.findById(clubId, resultId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<FitnessResultRow>(
      `UPDATE perf_fitness_results
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
