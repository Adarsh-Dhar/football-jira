import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface HousingSupportRow {
  id: string;
  club_id: string;
  case_id: string;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface HousingSupportListOptions {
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

export function toHousingSupport(row: HousingSupportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    caseId: row.case_id ?? undefined,
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type HousingSupport = ReturnType<typeof toHousingSupport>;

export class HousingSupportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    caseId: string;
    description?: string;
  }): Promise<HousingSupportRow> {
    const result = await this.db.query<HousingSupportRow>(
      `INSERT INTO accom_housing_support
         (club_id, case_id, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.caseId,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create housing-support record");
    }
    return row;
  }

  async findById(
    clubId: string,
    housing_supportId: string,
  ): Promise<HousingSupportRow | null> {
    const result = await this.db.query<HousingSupportRow>(
      `SELECT * FROM accom_housing_support
       WHERE club_id = $1 AND id = $2`,
      [clubId, housing_supportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: HousingSupportListOptions,
  ): Promise<{ rows: HousingSupportRow[]; total: number }> {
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
      this.db.query<HousingSupportRow>(
        `SELECT r.* FROM accom_housing_support r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_housing_support r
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
    housing_supportId: string,
    fields: {
      caseId?: string;
      description?: string;
      status?: string;
    },
  ): Promise<HousingSupportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, housing_supportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.caseId !== undefined) {
      push("case_id", fields.caseId);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, housing_supportId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<HousingSupportRow>(
      `UPDATE accom_housing_support
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
