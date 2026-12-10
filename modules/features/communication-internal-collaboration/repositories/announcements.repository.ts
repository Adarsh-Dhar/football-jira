import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AnnouncementsRow {
  id: string;
  club_id: string;
  title: string;
  body: string | null;
  audience: string | null;
  published_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AnnouncementsListOptions {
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

export function toAnnouncements(row: AnnouncementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    body: row.body ?? undefined,
    audience: row.audience ?? undefined,
    publishedAt: iso(row.published_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Announcements = ReturnType<typeof toAnnouncements>;

export class AnnouncementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    body?: string;
    audience?: string;
    publishedAt?: string;
  }): Promise<AnnouncementsRow> {
    const result = await this.db.query<AnnouncementsRow>(
      `INSERT INTO comms_announcements
         (club_id, title, body, audience, published_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.body,
        input.audience,
        input.publishedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create announcements record");
    }
    return row;
  }

  async findById(
    clubId: string,
    announcementsId: string,
  ): Promise<AnnouncementsRow | null> {
    const result = await this.db.query<AnnouncementsRow>(
      `SELECT * FROM comms_announcements
       WHERE club_id = $1 AND id = $2`,
      [clubId, announcementsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AnnouncementsListOptions,
  ): Promise<{ rows: AnnouncementsRow[]; total: number }> {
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
      this.db.query<AnnouncementsRow>(
        `SELECT r.* FROM comms_announcements r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_announcements r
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
    announcementsId: string,
    fields: {
      title?: string;
      body?: string;
      audience?: string;
      publishedAt?: string;
      status?: string;
    },
  ): Promise<AnnouncementsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, announcementsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.body !== undefined) {
      push("body", fields.body);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.publishedAt !== undefined) {
      push("published_at", fields.publishedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, announcementsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AnnouncementsRow>(
      `UPDATE comms_announcements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
