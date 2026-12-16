import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExpendituresRow {
  id: string;
  club_id: string;
  category: string;
  amount: number;
  incurred_on: string | null;
  matchweek_ref: string | null;
  budget_id: string | null;
  budget_line_id: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExpendituresListOptions {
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

export function toExpenditures(row: ExpendituresRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    category: row.category ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    incurredOn: row.incurred_on ?? undefined,
    matchweekRef: row.matchweek_ref ?? undefined,
    budgetId: row.budget_id ?? undefined,
    budgetLineId: row.budget_line_id ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Expenditures = ReturnType<typeof toExpenditures>;

export class ExpendituresRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    category: string;
    amount: number;
    incurredOn?: string;
    matchweekRef?: string;
    budgetId?: string;
    budgetLineId?: string;
  }): Promise<ExpendituresRow> {
    const result = await this.db.query<ExpendituresRow>(
      `INSERT INTO fin_expenditures
         (club_id, category, amount, incurred_on, matchweek_ref, budget_id, budget_line_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.category,
        input.amount,
        input.incurredOn,
        input.matchweekRef,
        input.budgetId,
        input.budgetLineId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create expenditures record");
    }
    return row;
  }

  async findById(
    clubId: string,
    expendituresId: string,
  ): Promise<ExpendituresRow | null> {
    const result = await this.db.query<ExpendituresRow>(
      `SELECT * FROM fin_expenditures
       WHERE club_id = $1 AND id = $2`,
      [clubId, expendituresId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExpendituresListOptions,
  ): Promise<{ rows: ExpendituresRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ExpendituresRow>(
        `SELECT r.* FROM fin_expenditures r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_expenditures r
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
    expendituresId: string,
    fields: {
      category?: string;
      amount?: number;
      incurredOn?: string;
      matchweekRef?: string;
      budgetId?: string;
      budgetLineId?: string | null;
    },
  ): Promise<ExpendituresRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, expendituresId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.incurredOn !== undefined) {
      push("incurred_on", fields.incurredOn);
    }
    if (fields.matchweekRef !== undefined) {
      push("matchweek_ref", fields.matchweekRef);
    }
    if (fields.budgetId !== undefined) {
      push("budget_id", fields.budgetId);
    }
    if (fields.budgetLineId !== undefined) {
      push("budget_line_id", fields.budgetLineId);
    }

    if (sets.length === 0) {
      return this.findById(clubId, expendituresId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExpendituresRow>(
      `UPDATE fin_expenditures
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
