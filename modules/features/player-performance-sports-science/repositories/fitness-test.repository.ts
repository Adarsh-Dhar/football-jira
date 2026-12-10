import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FitnessTestRow {
  id: string;
  club_id: string;
  test_name: string;
  scheduled_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FitnessTestListOptions {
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toFitnessTest(row: FitnessTestRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    testName: row.test_name,
    scheduledOn: isoDate(row.scheduled_on) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FitnessTest = ReturnType<typeof toFitnessTest>;

export class FitnessTestRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    testName: string;
    scheduledOn?: string;
  }): Promise<FitnessTestRow> {
    const result = await this.db.query<FitnessTestRow>(
      `INSERT INTO perf_fitness_tests
         (club_id, test_name, scheduled_on)
       VALUES ($1, $2, $3::date)
       RETURNING *`,
      [
        input.clubId,
        input.testName,
        input.scheduledOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fitness test");
    }
    return row;
  }

  async findById(
    clubId: string,
    testId: string,
  ): Promise<FitnessTestRow | null> {
    const result = await this.db.query<FitnessTestRow>(
      `SELECT * FROM perf_fitness_tests
       WHERE club_id = $1 AND id = $2`,
      [clubId, testId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FitnessTestListOptions,
  ): Promise<{ rows: FitnessTestRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`t.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FitnessTestRow>(
        `SELECT t.* FROM perf_fitness_tests t
         WHERE ${where}
         ORDER BY t.scheduled_on DESC NULLS LAST, t.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_fitness_tests t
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
    testId: string,
    fields: {
      testName?: string;
      scheduledOn?: string | null;
      status?: string;
    },
  ): Promise<FitnessTestRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, testId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.testName !== undefined) {
      push("test_name", fields.testName);
    }
    if (fields.scheduledOn !== undefined) {
      params.push(fields.scheduledOn);
      sets.push(`scheduled_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, testId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<FitnessTestRow>(
      `UPDATE perf_fitness_tests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
