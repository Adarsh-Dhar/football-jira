import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExpenseReportsRow {
  id: string;
  club_id: string;
  submitter_id: string;
  title: string;
  total: number | null;
  currency: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExpenseReportsListOptions {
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

export function toExpenseReports(row: ExpenseReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    submitterId: row.submitter_id ?? undefined,
    title: row.title ?? undefined,
    total: row.total == null ? undefined : Number(row.total),
    currency: row.currency ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ExpenseReports = ReturnType<typeof toExpenseReports>;

export class ExpenseReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    submitterId: string;
    title: string;
    total?: number;
    currency?: string;
  }): Promise<ExpenseReportsRow> {
    const result = await this.db.query<ExpenseReportsRow>(
      `INSERT INTO fin_expense_reports
         (club_id, submitter_id, title, total, currency)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.submitterId,
        input.title,
        input.total,
        input.currency,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create expense-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    expense_reportsId: string,
  ): Promise<ExpenseReportsRow | null> {
    const result = await this.db.query<ExpenseReportsRow>(
      `SELECT * FROM fin_expense_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, expense_reportsId],
    );
    return result.rows[0] ?? null;
  }

  /** Row lock for payment-style transactions (reimbursements). */
  async findByIdForUpdate(
    clubId: string,
    expense_reportsId: string,
  ): Promise<ExpenseReportsRow | null> {
    const result = await this.db.query<ExpenseReportsRow>(
      `SELECT * FROM fin_expense_reports
       WHERE club_id = $1 AND id = $2
       FOR UPDATE`,
      [clubId, expense_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExpenseReportsListOptions,
  ): Promise<{ rows: ExpenseReportsRow[]; total: number }> {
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
      this.db.query<ExpenseReportsRow>(
        `SELECT r.* FROM fin_expense_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_expense_reports r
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
    expense_reportsId: string,
    fields: {
      submitterId?: string;
      title?: string;
      total?: number;
      currency?: string;
      status?: string;
    },
  ): Promise<ExpenseReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, expense_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.submitterId !== undefined) {
      push("submitter_id", fields.submitterId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.total !== undefined) {
      push("total", fields.total);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, expense_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExpenseReportsRow>(
      `UPDATE fin_expense_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
