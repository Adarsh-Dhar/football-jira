import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface VideoSessionRow {
  id: string;
  club_id: string;
  title: string;
  scheduled_at: string | Date | null;
  audience: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface VideoSessionListOptions {
  status?: string;
  search?: string;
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

export function toVideoSession(row: VideoSessionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    audience: row.audience ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type VideoSession = ReturnType<typeof toVideoSession>;

export class VideoSessionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    scheduledAt?: string;
    audience?: string;
  }): Promise<VideoSessionRow> {
    const result = await this.db.query<VideoSessionRow>(
      `INSERT INTO tact_video_sessions
         (club_id, title, scheduled_at, audience)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.scheduledAt ?? null,
        input.audience ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create video session");
    }
    return row;
  }

  async findById(
    clubId: string,
    sessionId: string,
  ): Promise<VideoSessionRow | null> {
    const result = await this.db.query<VideoSessionRow>(
      `SELECT * FROM tact_video_sessions
       WHERE club_id = $1 AND id = $2`,
      [clubId, sessionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: VideoSessionListOptions,
  ): Promise<{ rows: VideoSessionRow[]; total: number }> {
    const conditions = ["v.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("v.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`v.title ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<VideoSessionRow>(
        `SELECT v.* FROM tact_video_sessions v
         WHERE ${where}
         ORDER BY v.scheduled_at NULLS LAST, v.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_video_sessions v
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
      scheduledAt?: string | null;
      audience?: string | null;
      status?: string;
    },
  ): Promise<VideoSessionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sessionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sessionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<VideoSessionRow>(
      `UPDATE tact_video_sessions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
