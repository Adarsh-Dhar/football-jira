import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExpensesRow {
  id: string;
  club_id: string;
  event_id: string;
  description: string;
  amount: number;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExpensesListOptions {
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

export function toExpenses(row: ExpensesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    description: row.description ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Expenses = ReturnType<typeof toExpenses>;

export class ExpensesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    description: string;
    amount: number;
  }): Promise<ExpensesRow> {
    const result = await this.db.query<ExpensesRow>(
      `INSERT INTO culture_expenses
         (club_id, event_id, description, amount)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.description,
        input.amount,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create expenses record");
    }
    return row;
  }

  async findById(
    clubId: string,
    expensesId: string,
  ): Promise<ExpensesRow | null> {
    const result = await this.db.query<ExpensesRow>(
      `SELECT * FROM culture_expenses
       WHERE club_id = $1 AND id = $2`,
      [clubId, expensesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExpensesListOptions,
  ): Promise<{ rows: ExpensesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ExpensesRow>(
        `SELECT r.* FROM culture_expenses r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_expenses r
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
    expensesId: string,
    fields: {
      eventId?: string;
      description?: string;
      amount?: number;
    },
  ): Promise<ExpensesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, expensesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.amount !== undefined) {
      push("amount", fields.amount);
    }

    if (sets.length === 0) {
      return this.findById(clubId, expensesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExpensesRow>(
      `UPDATE culture_expenses
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
