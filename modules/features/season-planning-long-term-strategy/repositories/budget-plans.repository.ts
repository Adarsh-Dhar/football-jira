import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BudgetPlansRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  department_id: string | null;
  amount: number | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BudgetPlansListOptions {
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

export function toBudgetPlans(row: BudgetPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type BudgetPlans = ReturnType<typeof toBudgetPlans>;

export class BudgetPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    departmentId?: string;
    amount?: number;
  }): Promise<BudgetPlansRow> {
    const result = await this.db.query<BudgetPlansRow>(
      `INSERT INTO season_budget_plans
         (club_id, title, season_id, department_id, amount)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.departmentId,
        input.amount,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create budget-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    budget_plansId: string,
  ): Promise<BudgetPlansRow | null> {
    const result = await this.db.query<BudgetPlansRow>(
      `SELECT * FROM season_budget_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, budget_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BudgetPlansListOptions,
  ): Promise<{ rows: BudgetPlansRow[]; total: number }> {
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
      this.db.query<BudgetPlansRow>(
        `SELECT r.* FROM season_budget_plans r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_budget_plans r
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
    budget_plansId: string,
    fields: {
      title?: string;
      seasonId?: string;
      departmentId?: string;
      amount?: number;
      status?: string;
    },
  ): Promise<BudgetPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, budget_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.seasonId !== undefined) {
      push("season_id", fields.seasonId);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, budget_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BudgetPlansRow>(
      `UPDATE season_budget_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
