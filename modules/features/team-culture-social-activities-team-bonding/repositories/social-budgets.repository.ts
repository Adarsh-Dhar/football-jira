import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SocialBudgetsRow {
  id: string;
  club_id: string;
  season: string;
  amount: number;
  currency: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SocialBudgetsListOptions {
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

export function toSocialBudgets(row: SocialBudgetsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    season: row.season ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    currency: row.currency ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SocialBudgets = ReturnType<typeof toSocialBudgets>;

export class SocialBudgetsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    season: string;
    amount: number;
    currency?: string;
  }): Promise<SocialBudgetsRow> {
    const result = await this.db.query<SocialBudgetsRow>(
      `INSERT INTO culture_social_budgets
         (club_id, season, amount, currency)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.season,
        input.amount,
        input.currency,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create social-budgets record");
    }
    return row;
  }

  async findById(
    clubId: string,
    social_budgetsId: string,
  ): Promise<SocialBudgetsRow | null> {
    const result = await this.db.query<SocialBudgetsRow>(
      `SELECT * FROM culture_social_budgets
       WHERE club_id = $1 AND id = $2`,
      [clubId, social_budgetsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SocialBudgetsListOptions,
  ): Promise<{ rows: SocialBudgetsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SocialBudgetsRow>(
        `SELECT r.* FROM culture_social_budgets r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_social_budgets r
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
    social_budgetsId: string,
    fields: {
      season?: string;
      amount?: number;
      currency?: string;
    },
  ): Promise<SocialBudgetsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, social_budgetsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.season !== undefined) {
      push("season", fields.season);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }

    if (sets.length === 0) {
      return this.findById(clubId, social_budgetsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SocialBudgetsRow>(
      `UPDATE culture_social_budgets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
