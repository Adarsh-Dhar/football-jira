import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TraditionsRow {
  id: string;
  club_id: string;
  title: string;
  description: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TraditionsListOptions {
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

export function toTraditions(row: TraditionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    description: row.description ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Traditions = ReturnType<typeof toTraditions>;

export class TraditionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    description?: string;
  }): Promise<TraditionsRow> {
    const result = await this.db.query<TraditionsRow>(
      `INSERT INTO culture_traditions
         (club_id, title, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create traditions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    traditionsId: string,
  ): Promise<TraditionsRow | null> {
    const result = await this.db.query<TraditionsRow>(
      `SELECT * FROM culture_traditions
       WHERE club_id = $1 AND id = $2`,
      [clubId, traditionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TraditionsListOptions,
  ): Promise<{ rows: TraditionsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TraditionsRow>(
        `SELECT r.* FROM culture_traditions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_traditions r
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
    traditionsId: string,
    fields: {
      title?: string;
      description?: string;
    },
  ): Promise<TraditionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, traditionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }

    if (sets.length === 0) {
      return this.findById(clubId, traditionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TraditionsRow>(
      `UPDATE culture_traditions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
