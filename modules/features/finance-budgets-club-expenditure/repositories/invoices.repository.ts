import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InvoicesRow {
  id: string;
  club_id: string;
  supplier_id: string | null;
  invoice_ref: string;
  amount: number;
  amount_paid?: number | null;
  currency: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  supplier_name?: string | null;
}

export interface InvoicesListOptions {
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

export function toInvoices(row: InvoicesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    supplierId: row.supplier_id ?? undefined,
    invoiceRef: row.invoice_ref ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    amountPaid:
      row.amount_paid == null ? undefined : Number(row.amount_paid),
    currency: row.currency ?? undefined,
    outstandingAmount:
      row.amount == null
        ? undefined
        : Math.max(Number(row.amount) - Number(row.amount_paid ?? 0), 0),
    dueOn: row.due_on ?? undefined,
    supplierName: row.supplier_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Invoices = ReturnType<typeof toInvoices>;

export class InvoicesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    supplierId?: string;
    invoiceRef: string;
    amount: number;
    currency?: string;
    dueOn?: string;
  }): Promise<InvoicesRow> {
    const result = await this.db.query<InvoicesRow>(
      `INSERT INTO fin_invoices
         (club_id, supplier_id, invoice_ref, amount, currency, due_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.supplierId,
        input.invoiceRef,
        input.amount,
        input.currency ?? null,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create invoices record");
    }
    return row;
  }

  async findById(
    clubId: string,
    invoicesId: string,
  ): Promise<InvoicesRow | null> {
    const result = await this.db.query<InvoicesRow>(
      `SELECT r.*, s.name AS supplier_name
       FROM fin_invoices r
       LEFT JOIN fin_suppliers s
             ON s.club_id = r.club_id AND s.id = r.supplier_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, invoicesId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Row-locking read used inside payment transactions. Concurrent
   * payments serialise on this lock so the outstanding balance is
   * always recalculated against committed payment rows.
   */
  async findByIdForUpdate(
    clubId: string,
    invoicesId: string,
  ): Promise<InvoicesRow | null> {
    const result = await this.db.query<InvoicesRow>(
      `SELECT * FROM fin_invoices
       WHERE club_id = $1 AND id = $2
       FOR UPDATE`,
      [clubId, invoicesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InvoicesListOptions,
  ): Promise<{ rows: InvoicesRow[]; total: number }> {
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
      this.db.query<InvoicesRow>(
        `SELECT r.*, s.name AS supplier_name
         FROM fin_invoices r
       LEFT JOIN fin_suppliers s
                      ON s.club_id = r.club_id AND s.id = r.supplier_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_invoices r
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
    invoicesId: string,
    fields: {
      supplierId?: string;
      invoiceRef?: string;
      amount?: number;
      amountPaid?: number;
      currency?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<InvoicesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, invoicesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.supplierId !== undefined) {
      push("supplier_id", fields.supplierId);
    }
    if (fields.invoiceRef !== undefined) {
      push("invoice_ref", fields.invoiceRef);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.amountPaid !== undefined) {
      push("amount_paid", fields.amountPaid);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, invoicesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InvoicesRow>(
      `UPDATE fin_invoices
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
