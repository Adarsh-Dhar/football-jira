import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BudgetLinesRow {
  id: string;
  club_id: string;
  budget_id: string;
  category: string;
  planned_amount: number;
  created_at: string | Date;
  updated_at: string | Date;
  budget_name?: string | null;
}

export interface BudgetLinesListOptions {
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

export function toBudgetLines(row: BudgetLinesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    budgetId: row.budget_id ?? undefined,
    category: row.category ?? undefined,
    plannedAmount: row.planned_amount == null ? undefined : Number(row.planned_amount),
    budgetName: row.budget_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type BudgetLines = ReturnType<typeof toBudgetLines>;

export class BudgetLinesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    budgetId: string;
    category: string;
    plannedAmount: number;
  }): Promise<BudgetLinesRow> {
    const result = await this.db.query<BudgetLinesRow>(
      `INSERT INTO fin_budget_lines
         (club_id, budget_id, category, planned_amount)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.budgetId,
        input.category,
        input.plannedAmount,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create budget-lines record");
    }
    return row;
  }

  async findById(
    clubId: string,
    budget_linesId: string,
  ): Promise<BudgetLinesRow | null> {
    const result = await this.db.query<BudgetLinesRow>(
      `SELECT r.*, b.name AS budget_name
       FROM fin_budget_lines r
       LEFT JOIN fin_budgets b
             ON b.club_id = r.club_id AND b.id = r.budget_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, budget_linesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BudgetLinesListOptions,
  ): Promise<{ rows: BudgetLinesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<BudgetLinesRow>(
        `SELECT r.*, b.name AS budget_name
         FROM fin_budget_lines r
       LEFT JOIN fin_budgets b
                      ON b.club_id = r.club_id AND b.id = r.budget_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_budget_lines r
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
   * Actual spend per budget line, summed from fin_expenditures
   * rows linked via budget_line_id. Returns a map of
   * budgetLineId -> total.
   */
  async spentTotalsByLine(
    clubId: string,
    budgetLineIds: string[],
  ): Promise<Record<string, number>> {
    if (budgetLineIds.length === 0) {
      return {};
    }

    const result = await this.db.query<{
      budget_line_id: string;
      total: string | null;
    }>(
      `SELECT
         budget_line_id,
         COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expenditures
       WHERE club_id = $1
         AND budget_line_id = ANY($2::uuid[])
       GROUP BY budget_line_id`,
      [clubId, budgetLineIds],
    );

    const totals: Record<string, number> = {};

    for (const row of result.rows) {
      totals[row.budget_line_id] = Number(row.total ?? 0);
    }

    return totals;
  }

  async update(
    clubId: string,
    budget_linesId: string,
    fields: {
      budgetId?: string;
      category?: string;
      plannedAmount?: number;
    },
  ): Promise<BudgetLinesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, budget_linesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.budgetId !== undefined) {
      push("budget_id", fields.budgetId);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.plannedAmount !== undefined) {
      push("planned_amount", fields.plannedAmount);
    }

    if (sets.length === 0) {
      return this.findById(clubId, budget_linesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BudgetLinesRow>(
      `UPDATE fin_budget_lines
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
