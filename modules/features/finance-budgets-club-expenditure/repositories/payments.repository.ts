import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PaymentsRow {
  id: string;
  club_id: string;
  invoice_id: string;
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

export interface PaymentsListOptions {
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  // Date columns come back as 'YYYY-MM-DD' strings; keep them as-is.
  return String(value);
}

export function toPayments(row: PaymentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    invoiceId: row.invoice_id,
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

export type Payments = ReturnType<typeof toPayments>;

export class PaymentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    invoiceId: string;
    amount: number;
    currency?: string;
    paidOn: string;
    method: string;
    reference?: string;
    recordedBy?: string;
  }): Promise<PaymentsRow> {
    const result = await this.db.query<PaymentsRow>(
      `INSERT INTO fin_payments
         (club_id, invoice_id, amount, currency, paid_on, method,
          reference, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        input.clubId,
        input.invoiceId,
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
      throw databaseError("Failed to create payments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    paymentId: string,
  ): Promise<PaymentsRow | null> {
    const result = await this.db.query<PaymentsRow>(
      `SELECT * FROM fin_payments
       WHERE club_id = $1 AND id = $2`,
      [clubId, paymentId],
    );
    return result.rows[0] ?? null;
  }

  async listByInvoice(
    clubId: string,
    invoiceId: string,
    options: PaymentsListOptions,
  ): Promise<{ rows: PaymentsRow[]; total: number }> {
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<PaymentsRow>(
        `SELECT * FROM fin_payments
         WHERE club_id = $1 AND invoice_id = $2 AND status = 'recorded'
         ORDER BY paid_on DESC, created_at DESC
         LIMIT $3 OFFSET $4`,
        [clubId, invoiceId, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_payments
         WHERE club_id = $1 AND invoice_id = $2 AND status = 'recorded'`,
        [clubId, invoiceId],
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /**
   * Sum of recorded (non-voided) payments for an invoice. Used as
   * the authoritative outstanding-balance source inside payment
   * transactions.
   */
  async recordedTotal(
    clubId: string,
    invoiceId: string,
  ): Promise<number> {
    const result = await this.db.query<{ total: string | null }>(
      `SELECT COALESCE(SUM(amount), 0)::text AS total
       FROM fin_payments
       WHERE club_id = $1 AND invoice_id = $2 AND status = 'recorded'`,
      [clubId, invoiceId],
    );
    return Number(result.rows[0]?.total ?? 0);
  }

  /**
   * Distinct currencies found on recorded payments for an invoice.
   * Callers use this to detect legacy mixed-currency history that
   * can no longer be summed safely and must be reconciled first.
   */
  async recordedCurrencies(
    clubId: string,
    invoiceId: string,
  ): Promise<string[]> {
    const result = await this.db.query<{ currency: string }>(
      `SELECT DISTINCT currency
       FROM fin_payments
       WHERE club_id = $1 AND invoice_id = $2
         AND status = 'recorded' AND currency IS NOT NULL`,
      [clubId, invoiceId],
    );
    return result.rows.map((row) => String(row.currency).toUpperCase());
  }
}
