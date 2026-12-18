import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PurchaseRequestsRow {
  id: string;
  club_id: string;
  title: string;
  amount: number;
  requester_id: string | null;
  budget_id: string | null;
  currency: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  requester_name?: string | null;
}

export interface PurchaseRequestsListOptions {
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

export function toPurchaseRequests(row: PurchaseRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    requesterId: row.requester_id ?? undefined,
    budgetId: row.budget_id ?? undefined,
    currency: row.currency ?? undefined,
    requesterName: row.requester_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PurchaseRequests = ReturnType<typeof toPurchaseRequests>;

export class PurchaseRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    amount: number;
    requesterId?: string;
    budgetId?: string;
    currency?: string;
  }): Promise<PurchaseRequestsRow> {
    const result = await this.db.query<PurchaseRequestsRow>(
      `INSERT INTO fin_purchase_requests
         (club_id, title, amount, requester_id, budget_id, currency)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.amount,
        input.requesterId,
        input.budgetId,
        input.currency ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create purchase-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    purchase_requestsId: string,
  ): Promise<PurchaseRequestsRow | null> {
    const result = await this.db.query<PurchaseRequestsRow>(
      `SELECT r.*, s.full_name AS requester_name
       FROM fin_purchase_requests r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.requester_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, purchase_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PurchaseRequestsListOptions,
  ): Promise<{ rows: PurchaseRequestsRow[]; total: number }> {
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
      this.db.query<PurchaseRequestsRow>(
        `SELECT r.*, s.full_name AS requester_name
         FROM fin_purchase_requests r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.requester_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_purchase_requests r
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
    purchase_requestsId: string,
    fields: {
      title?: string;
      amount?: number;
      requesterId?: string;
      budgetId?: string;
      currency?: string;
      status?: string;
    },
  ): Promise<PurchaseRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, purchase_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }
    if (fields.requesterId !== undefined) {
      push("requester_id", fields.requesterId);
    }
    if (fields.budgetId !== undefined) {
      push("budget_id", fields.budgetId);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, purchase_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PurchaseRequestsRow>(
      `UPDATE fin_purchase_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
