import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BudgetsRow {
  id: string;
  club_id: string;
  department_id: string | null;
  name: string;
  fiscal_year: string;
  amount: number;
  currency: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BudgetsListOptions {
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

export function toBudgets(row: BudgetsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    departmentId: row.department_id ?? undefined,
    name: row.name ?? undefined,
    fiscalYear: row.fiscal_year ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    currency: row.currency ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Budgets = ReturnType<typeof toBudgets>;

export class BudgetsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    departmentId?: string;
    name: string;
    fiscalYear: string;
    amount: number;
    currency?: string;
  }): Promise<BudgetsRow> {
    const result = await this.db.query<BudgetsRow>(
      `INSERT INTO fin_budgets
         (club_id, department_id, name, fiscal_year, amount, currency)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.departmentId,
        input.name,
        input.fiscalYear,
        input.amount,
        input.currency,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create budgets record");
    }
    return row;
  }

  async findById(
    clubId: string,
    budgetsId: string,
  ): Promise<BudgetsRow | null> {
    const result = await this.db.query<BudgetsRow>(
      `SELECT * FROM fin_budgets
       WHERE club_id = $1 AND id = $2`,
      [clubId, budgetsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BudgetsListOptions,
  ): Promise<{ rows: BudgetsRow[]; total: number }> {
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
      this.db.query<BudgetsRow>(
        `SELECT r.* FROM fin_budgets r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_budgets r
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /**
   * Actual spend per budget, summed from fin_expenditures rows
   * linked via budget_id. Returns a map of budgetId -> total.
   */
  async spentTotals(
    clubId: string,
    budgetIds: string[],
  ): Promise<Record<string, number>> {
    if (budgetIds.length === 0) {
      return {};
    }
    const result = await this.db.query<{
      budget_id: string;
      total: string | null;
    }>(
      `SELECT budget_id, COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expenditures
       WHERE club_id = $1 AND budget_id = ANY($2::uuid[])
       GROUP BY budget_id`,
      [clubId, budgetIds],
    );
    const totals: Record<string, number> = {};
    for (const row of result.rows) {
      totals[row.budget_id] = Number(row.total ?? 0);
    }
    return totals;
  }

  async update(
    clubId: string,
    budgetsId: string,
    fields: {
      departmentId?: string;
      name?: string;
      fiscalYear?: string;
      amount?: number;
      currency?: string;
      status?: string;
    },
  ): Promise<BudgetsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, budgetsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.fiscalYear !== undefined) {
      push("fiscal_year", fields.fiscalYear);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, budgetsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BudgetsRow>(
      `UPDATE fin_budgets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
