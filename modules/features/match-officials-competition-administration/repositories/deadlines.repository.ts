import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DeadlinesRow {
  id: string;
  club_id: string;
  title: string;
  due_on: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DeadlinesListOptions {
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

export function toDeadlines(row: DeadlinesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Deadlines = ReturnType<typeof toDeadlines>;

export class DeadlinesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    dueOn: string;
  }): Promise<DeadlinesRow> {
    const result = await this.db.query<DeadlinesRow>(
      `INSERT INTO comp_deadlines
         (club_id, title, due_on)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create deadlines record");
    }
    return row;
  }

  async findById(
    clubId: string,
    deadlinesId: string,
  ): Promise<DeadlinesRow | null> {
    const result = await this.db.query<DeadlinesRow>(
      `SELECT * FROM comp_deadlines
       WHERE club_id = $1 AND id = $2`,
      [clubId, deadlinesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DeadlinesListOptions,
  ): Promise<{ rows: DeadlinesRow[]; total: number }> {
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
      this.db.query<DeadlinesRow>(
        `SELECT r.* FROM comp_deadlines r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_deadlines r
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
    deadlinesId: string,
    fields: {
      title?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<DeadlinesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, deadlinesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, deadlinesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DeadlinesRow>(
      `UPDATE comp_deadlines
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
