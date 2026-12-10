import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchdayCoverRow {
  id: string;
  club_id: string;
  fixture_id: string;
  staff_id: string | null;
  coverage_type: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MatchdayCoverListOptions {
  status?: string;
  fixtureId?: string;
  staffId?: string;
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

export function toMatchdayCover(row: MatchdayCoverRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    staffId: row.staff_id ?? undefined,
    coverageType: row.coverage_type,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchdayCover = ReturnType<typeof toMatchdayCover>;

export class MatchdayCoverRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    staffId?: string;
    coverageType: string;
  }): Promise<MatchdayCoverRow> {
    const result = await this.db.query<MatchdayCoverRow>(
      `INSERT INTO medp_matchday_cover
         (club_id, fixture_id, staff_id, coverage_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.staffId ?? null,
        input.coverageType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchday cover request");
    }
    return row;
  }

  async findById(
    clubId: string,
    coverId: string,
  ): Promise<MatchdayCoverRow | null> {
    const result = await this.db.query<MatchdayCoverRow>(
      `SELECT * FROM medp_matchday_cover
       WHERE club_id = $1 AND id = $2`,
      [clubId, coverId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchdayCoverListOptions,
  ): Promise<{ rows: MatchdayCoverRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.fixtureId) {
      add("fixture_id = ?", options.fixtureId);
    }
    if (options.staffId) {
      add("staff_id = ?", options.staffId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchdayCoverRow>(
        `SELECT * FROM medp_matchday_cover
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_matchday_cover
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
    coverId: string,
    fields: {
      fixtureId?: string;
      staffId?: string | null;
      coverageType?: string;
      status?: string;
    },
  ): Promise<MatchdayCoverRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, coverId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.coverageType !== undefined) {
      push("coverage_type", fields.coverageType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, coverId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchdayCoverRow>(
      `UPDATE medp_matchday_cover
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
