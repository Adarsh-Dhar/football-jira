import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FineFundLedgerRow {
  id: string;
  club_id: string;
  entry_type: string;
  amount: number;
  description: string | null;
  fine_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FineFundLedgerListOptions {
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

export function toFineFundLedger(row: FineFundLedgerRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    entryType: row.entry_type ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    description: row.description ?? undefined,
    fineRef: row.fine_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FineFundLedger = ReturnType<typeof toFineFundLedger>;

export class FineFundLedgerRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    entryType: string;
    amount: number;
    description?: string;
    fineRef?: string;
  }): Promise<FineFundLedgerRow> {
    const result = await this.db.query<FineFundLedgerRow>(
      `INSERT INTO fin_fine_fund_ledger
         (club_id, entry_type, amount, description, fine_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.entryType,
        input.amount,
        input.description,
        input.fineRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fine-fund-ledger record");
    }
    return row;
  }

  async findById(
    clubId: string,
    fine_fund_ledgerId: string,
  ): Promise<FineFundLedgerRow | null> {
    const result = await this.db.query<FineFundLedgerRow>(
      `SELECT * FROM fin_fine_fund_ledger
       WHERE club_id = $1 AND id = $2`,
      [clubId, fine_fund_ledgerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FineFundLedgerListOptions,
  ): Promise<{ rows: FineFundLedgerRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FineFundLedgerRow>(
        `SELECT r.* FROM fin_fine_fund_ledger r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_fine_fund_ledger r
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
    fine_fund_ledgerId: string,
    fields: {
      entryType?: string;
      amount?: number;
      description?: string;
      fineRef?: string;
    },
  ): Promise<FineFundLedgerRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, fine_fund_ledgerId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.entryType !== undefined) {
      push("entry_type", fields.entryType);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.fineRef !== undefined) {
      push("fine_ref", fields.fineRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, fine_fund_ledgerId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FineFundLedgerRow>(
      `UPDATE fin_fine_fund_ledger
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
