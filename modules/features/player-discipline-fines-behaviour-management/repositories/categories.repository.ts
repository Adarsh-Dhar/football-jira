import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CategoriesRow {
  id: string;
  club_id: string;
  name: string;
  category_group: string;
  policy_id: string | null;
  default_amount: number | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CategoriesListOptions {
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

export function toCategories(row: CategoriesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    categoryGroup: row.category_group ?? undefined,
    policyId: row.policy_id ?? undefined,
    defaultAmount: row.default_amount == null ? undefined : Number(row.default_amount),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Categories = ReturnType<typeof toCategories>;

export class CategoriesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    categoryGroup: string;
    policyId?: string;
    defaultAmount?: number;
  }): Promise<CategoriesRow> {
    const result = await this.db.query<CategoriesRow>(
      `INSERT INTO disc_categories
         (club_id, name, category_group, policy_id, default_amount)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.categoryGroup,
        input.policyId,
        input.defaultAmount,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create categories record");
    }
    return row;
  }

  async findById(
    clubId: string,
    categoriesId: string,
  ): Promise<CategoriesRow | null> {
    const result = await this.db.query<CategoriesRow>(
      `SELECT * FROM disc_categories
       WHERE club_id = $1 AND id = $2`,
      [clubId, categoriesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CategoriesListOptions,
  ): Promise<{ rows: CategoriesRow[]; total: number }> {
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
      this.db.query<CategoriesRow>(
        `SELECT r.* FROM disc_categories r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_categories r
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
    categoriesId: string,
    fields: {
      name?: string;
      categoryGroup?: string;
      policyId?: string;
      defaultAmount?: number;
      status?: string;
    },
  ): Promise<CategoriesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, categoriesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.categoryGroup !== undefined) {
      push("category_group", fields.categoryGroup);
    }
    if (fields.policyId !== undefined) {
      push("policy_id", fields.policyId);
    }
    if (fields.defaultAmount !== undefined) {
      push("default_amount", fields.defaultAmount);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, categoriesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CategoriesRow>(
      `UPDATE disc_categories
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
