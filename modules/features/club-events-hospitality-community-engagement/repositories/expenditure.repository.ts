import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExpenditureRow {
  id: string;
  club_id: string;
  event_id: string;
  description: string;
  amount: number;
  currency: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExpenditureListOptions {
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

export function toExpenditure(row: ExpenditureRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    description: row.description ?? undefined,
    amount: row.amount == null ? undefined : Number(row.amount),
    currency: row.currency ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Expenditure = ReturnType<typeof toExpenditure>;

export class ExpenditureRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    description: string;
    amount: number;
    currency?: string;
  }): Promise<ExpenditureRow> {
    const result = await this.db.query<ExpenditureRow>(
      `INSERT INTO cevent_expenditure
         (club_id, event_id, description, amount, currency)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.description,
        input.amount,
        input.currency,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create expenditure record");
    }
    return row;
  }

  async findById(
    clubId: string,
    expenditureId: string,
  ): Promise<ExpenditureRow | null> {
    const result = await this.db.query<ExpenditureRow>(
      `SELECT * FROM cevent_expenditure
       WHERE club_id = $1 AND id = $2`,
      [clubId, expenditureId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExpenditureListOptions,
  ): Promise<{ rows: ExpenditureRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ExpenditureRow>(
        `SELECT r.* FROM cevent_expenditure r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_expenditure r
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
    expenditureId: string,
    fields: {
      eventId?: string;
      description?: string;
      amount?: number;
      currency?: string;
    },
  ): Promise<ExpenditureRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, expenditureId];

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
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }

    if (sets.length === 0) {
      return this.findById(clubId, expenditureId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExpenditureRow>(
      `UPDATE cevent_expenditure
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
