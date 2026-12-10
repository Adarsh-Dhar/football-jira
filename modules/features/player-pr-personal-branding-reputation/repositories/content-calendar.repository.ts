import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ContentCalendarRow {
  id: string;
  club_id: string;
  title: string;
  platform: string;
  scheduled_at: string | null;
  player_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContentCalendarListOptions {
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

export function toContentCalendar(row: ContentCalendarRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    platform: row.platform ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    playerId: row.player_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ContentCalendar = ReturnType<typeof toContentCalendar>;

export class ContentCalendarRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    platform: string;
    scheduledAt?: string;
    playerId?: string;
  }): Promise<ContentCalendarRow> {
    const result = await this.db.query<ContentCalendarRow>(
      `INSERT INTO ppr_content_calendar
         (club_id, title, platform, scheduled_at, player_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.platform,
        input.scheduledAt,
        input.playerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create content-calendar record");
    }
    return row;
  }

  async findById(
    clubId: string,
    content_calendarId: string,
  ): Promise<ContentCalendarRow | null> {
    const result = await this.db.query<ContentCalendarRow>(
      `SELECT * FROM ppr_content_calendar
       WHERE club_id = $1 AND id = $2`,
      [clubId, content_calendarId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContentCalendarListOptions,
  ): Promise<{ rows: ContentCalendarRow[]; total: number }> {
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
      this.db.query<ContentCalendarRow>(
        `SELECT r.* FROM ppr_content_calendar r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_content_calendar r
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
    content_calendarId: string,
    fields: {
      title?: string;
      platform?: string;
      scheduledAt?: string;
      playerId?: string;
      status?: string;
    },
  ): Promise<ContentCalendarRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, content_calendarId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.platform !== undefined) {
      push("platform", fields.platform);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, content_calendarId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ContentCalendarRow>(
      `UPDATE ppr_content_calendar
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
