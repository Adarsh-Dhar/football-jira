import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SessionRow {
  id: string;
  club_id: string;
  title: string;
  session_date: string | Date;
  start_time: string | null;
  location: string | null;
  focus: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SessionListOptions {
  status?: string;
  from?: string;
  to?: string;
  sort?: string;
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

function dateOnly(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export function toSession(row: SessionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    sessionDate: dateOnly(row.session_date),
    startTime: row.start_time ?? undefined,
    location: row.location ?? undefined,
    focus: row.focus ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Session = ReturnType<typeof toSession>;

export class SessionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    sessionDate: string;
    startTime?: string;
    location?: string;
    focus?: string;
  }): Promise<SessionRow> {
    const result = await this.db.query<SessionRow>(
      `INSERT INTO coach_sessions
         (club_id, title, session_date, start_time, location, focus)
       VALUES ($1, $2, $3::date, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.sessionDate,
        input.startTime ?? null,
        input.location ?? null,
        input.focus ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create session");
    }
    return row;
  }

  async findById(
    clubId: string,
    sessionId: string,
  ): Promise<SessionRow | null> {
    const result = await this.db.query<SessionRow>(
      `SELECT * FROM coach_sessions
       WHERE club_id = $1 AND id = $2`,
      [clubId, sessionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SessionListOptions,
  ): Promise<{ rows: SessionRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("s.status = ?", options.status);
    }
    if (options.from) {
      add("s.session_date >= ?::date", options.from);
    }
    if (options.to) {
      add("s.session_date <= ?::date", options.to);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;
    const direction = options.sort === "asc" ? "ASC" : "DESC";

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SessionRow>(
        `SELECT s.* FROM coach_sessions s
         WHERE ${where}
         ORDER BY s.session_date ${direction}, s.start_time ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_sessions s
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
    sessionId: string,
    fields: {
      title?: string;
      sessionDate?: string;
      startTime?: string | null;
      location?: string | null;
      focus?: string | null;
      status?: string;
    },
  ): Promise<SessionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sessionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.sessionDate !== undefined) {
      params.push(fields.sessionDate);
      sets.push(`session_date = $${params.length}::date`);
    }
    if (fields.startTime !== undefined) {
      push("start_time", fields.startTime);
    }
    if (fields.location !== undefined) {
      push("location", fields.location);
    }
    if (fields.focus !== undefined) {
      push("focus", fields.focus);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sessionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SessionRow>(
      `UPDATE coach_sessions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
