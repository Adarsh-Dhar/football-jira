import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MediaRequestsRow {
  id: string;
  club_id: string;
  title: string;
  outlet: string | null;
  requested_by: string | null;
  due_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  requester_name?: string | null;
}

export interface MediaRequestsListOptions {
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

export function toMediaRequests(row: MediaRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    outlet: row.outlet ?? undefined,
    requestedBy: row.requested_by ?? undefined,
    dueAt: iso(row.due_at) ?? undefined,
    requesterName: row.requester_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MediaRequests = ReturnType<typeof toMediaRequests>;

export class MediaRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    outlet?: string;
    requestedBy?: string;
    dueAt?: string;
  }): Promise<MediaRequestsRow> {
    const result = await this.db.query<MediaRequestsRow>(
      `INSERT INTO media_media_requests
         (club_id, title, outlet, requested_by, due_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.outlet,
        input.requestedBy,
        input.dueAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create media-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    media_requestsId: string,
  ): Promise<MediaRequestsRow | null> {
    const result = await this.db.query<MediaRequestsRow>(
      `SELECT r.*, s.full_name AS requester_name
       FROM media_media_requests r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.requested_by
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, media_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MediaRequestsListOptions,
  ): Promise<{ rows: MediaRequestsRow[]; total: number }> {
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
      this.db.query<MediaRequestsRow>(
        `SELECT r.*, s.full_name AS requester_name
         FROM media_media_requests r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.requested_by
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM media_media_requests r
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
    media_requestsId: string,
    fields: {
      title?: string;
      outlet?: string;
      requestedBy?: string;
      dueAt?: string;
      status?: string;
    },
  ): Promise<MediaRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, media_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.outlet !== undefined) {
      push("outlet", fields.outlet);
    }
    if (fields.requestedBy !== undefined) {
      push("requested_by", fields.requestedBy);
    }
    if (fields.dueAt !== undefined) {
      push("due_at", fields.dueAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, media_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MediaRequestsRow>(
      `UPDATE media_media_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
