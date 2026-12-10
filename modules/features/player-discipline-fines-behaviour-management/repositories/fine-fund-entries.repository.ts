import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FineFundEntriesRow {
  id: string;
  club_id: string;
  entry_type: string;
  amount: number;
  purpose: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FineFundEntriesListOptions {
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

export function toFineFundEntries(row: FineFundEntriesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    entryType: row.entry_type ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    purpose: row.purpose ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FineFundEntries = ReturnType<typeof toFineFundEntries>;

export class FineFundEntriesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    entryType: string;
    amount: number;
    purpose?: string;
  }): Promise<FineFundEntriesRow> {
    const result = await this.db.query<FineFundEntriesRow>(
      `INSERT INTO disc_fine_fund_entries
         (club_id, entry_type, amount, purpose)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.entryType,
        input.amount,
        input.purpose,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fine-fund-entries record");
    }
    return row;
  }

  async findById(
    clubId: string,
    fine_fund_entriesId: string,
  ): Promise<FineFundEntriesRow | null> {
    const result = await this.db.query<FineFundEntriesRow>(
      `SELECT * FROM disc_fine_fund_entries
       WHERE club_id = $1 AND id = $2`,
      [clubId, fine_fund_entriesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FineFundEntriesListOptions,
  ): Promise<{ rows: FineFundEntriesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FineFundEntriesRow>(
        `SELECT r.* FROM disc_fine_fund_entries r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_fine_fund_entries r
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
    fine_fund_entriesId: string,
    fields: {
      entryType?: string;
      amount?: number;
      purpose?: string;
    },
  ): Promise<FineFundEntriesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, fine_fund_entriesId];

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
    if (fields.purpose !== undefined) {
      push("purpose", fields.purpose);
    }

    if (sets.length === 0) {
      return this.findById(clubId, fine_fund_entriesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FineFundEntriesRow>(
      `UPDATE disc_fine_fund_entries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
