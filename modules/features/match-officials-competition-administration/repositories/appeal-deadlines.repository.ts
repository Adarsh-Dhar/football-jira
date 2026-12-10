import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AppealDeadlinesRow {
  id: string;
  club_id: string;
  notice_id: string;
  due_on: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AppealDeadlinesListOptions {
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

export function toAppealDeadlines(row: AppealDeadlinesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    noticeId: row.notice_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AppealDeadlines = ReturnType<typeof toAppealDeadlines>;

export class AppealDeadlinesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    noticeId: string;
    dueOn: string;
  }): Promise<AppealDeadlinesRow> {
    const result = await this.db.query<AppealDeadlinesRow>(
      `INSERT INTO comp_appeal_deadlines
         (club_id, notice_id, due_on)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.noticeId,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create appeal-deadlines record");
    }
    return row;
  }

  async findById(
    clubId: string,
    appeal_deadlinesId: string,
  ): Promise<AppealDeadlinesRow | null> {
    const result = await this.db.query<AppealDeadlinesRow>(
      `SELECT * FROM comp_appeal_deadlines
       WHERE club_id = $1 AND id = $2`,
      [clubId, appeal_deadlinesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AppealDeadlinesListOptions,
  ): Promise<{ rows: AppealDeadlinesRow[]; total: number }> {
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
      this.db.query<AppealDeadlinesRow>(
        `SELECT r.* FROM comp_appeal_deadlines r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_appeal_deadlines r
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
    appeal_deadlinesId: string,
    fields: {
      noticeId?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<AppealDeadlinesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, appeal_deadlinesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.noticeId !== undefined) {
      push("notice_id", fields.noticeId);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, appeal_deadlinesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AppealDeadlinesRow>(
      `UPDATE comp_appeal_deadlines
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
