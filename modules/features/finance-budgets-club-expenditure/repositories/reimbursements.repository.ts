import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReimbursementsRow {
  id: string;
  club_id: string;
  expense_report_id: string;
  amount: number;
  currency: string | null;
  paid_on: string | Date;
  method: string;
  reference: string | null;
  recorded_by: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReimbursementsListOptions {
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toReimbursements(row: ReimbursementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    expenseReportId: row.expense_report_id,
    amount: row.amount == null ? undefined : Number(row.amount),
    currency: row.currency ?? undefined,
    paidOn: iso(row.paid_on) ?? undefined,
    method: row.method,
    reference: row.reference ?? undefined,
    recordedBy: row.recorded_by ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Reimbursements = ReturnType<typeof toReimbursements>;

export class ReimbursementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    expenseReportId: string;
    amount: number;
    currency?: string;
    paidOn: string;
    method: string;
    reference?: string;
    recordedBy?: string;
  }): Promise<ReimbursementsRow> {
    const result = await this.db.query<ReimbursementsRow>(
      `INSERT INTO fin_expense_reimbursements
         (club_id, expense_report_id, amount, currency, paid_on,
          method, reference, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        input.clubId,
        input.expenseReportId,
        input.amount,
        input.currency ?? null,
        input.paidOn,
        input.method,
        input.reference ?? null,
        input.recordedBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create reimbursement record");
    }
    return row;
  }

  async findById(
    clubId: string,
    reimbursementId: string,
  ): Promise<ReimbursementsRow | null> {
    const result = await this.db.query<ReimbursementsRow>(
      `SELECT * FROM fin_expense_reimbursements
       WHERE club_id = $1 AND id = $2`,
      [clubId, reimbursementId],
    );
    return result.rows[0] ?? null;
  }

  async listByReport(
    clubId: string,
    expenseReportId: string,
    options: ReimbursementsListOptions,
  ): Promise<{ rows: ReimbursementsRow[]; total: number }> {
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReimbursementsRow>(
        `SELECT * FROM fin_expense_reimbursements
         WHERE club_id = $1 AND expense_report_id = $2
           AND status = 'recorded'
         ORDER BY paid_on DESC, created_at DESC
         LIMIT $3 OFFSET $4`,
        [clubId, expenseReportId, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_expense_reimbursements
         WHERE club_id = $1 AND expense_report_id = $2
           AND status = 'recorded'`,
        [clubId, expenseReportId],
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /** Count of recorded (non-voided) reimbursements for a report. */
  async recordedCount(
    clubId: string,
    expenseReportId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM fin_expense_reimbursements
       WHERE club_id = $1 AND expense_report_id = $2
         AND status = 'recorded'`,
      [clubId, expenseReportId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }

  /**
   * Sum of recorded (non-voided) reimbursements for an expense
   * report. Authoritative source for the outstanding balance.
   */
  async recordedTotal(
    clubId: string,
    expenseReportId: string,
  ): Promise<number> {
    const result = await this.db.query<{ total: string | null }>(
      `SELECT COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expense_reimbursements
       WHERE club_id = $1 AND expense_report_id = $2
         AND status = 'recorded'`,
      [clubId, expenseReportId],
    );
    return Number(result.rows[0]?.total ?? 0);
  }
}
