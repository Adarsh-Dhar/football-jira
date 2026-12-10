import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MeetingsRow {
  id: string;
  club_id: string;
  title: string;
  starts_at: string | null;
  ends_at: string | null;
  location: string | null;
  minutes: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MeetingsListOptions {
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

export function toMeetings(row: MeetingsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    endsAt: iso(row.ends_at) ?? undefined,
    location: row.location ?? undefined,
    minutes: row.minutes ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Meetings = ReturnType<typeof toMeetings>;

export class MeetingsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    startsAt?: string;
    endsAt?: string;
    location?: string;
    minutes?: string;
  }): Promise<MeetingsRow> {
    const result = await this.db.query<MeetingsRow>(
      `INSERT INTO comms_meetings
         (club_id, title, starts_at, ends_at, location, minutes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.startsAt,
        input.endsAt,
        input.location,
        input.minutes,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create meetings record");
    }
    return row;
  }

  async findById(
    clubId: string,
    meetingsId: string,
  ): Promise<MeetingsRow | null> {
    const result = await this.db.query<MeetingsRow>(
      `SELECT * FROM comms_meetings
       WHERE club_id = $1 AND id = $2`,
      [clubId, meetingsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MeetingsListOptions,
  ): Promise<{ rows: MeetingsRow[]; total: number }> {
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
      this.db.query<MeetingsRow>(
        `SELECT r.* FROM comms_meetings r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_meetings r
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
    meetingsId: string,
    fields: {
      title?: string;
      startsAt?: string;
      endsAt?: string;
      location?: string;
      minutes?: string;
      status?: string;
    },
  ): Promise<MeetingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, meetingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.endsAt !== undefined) {
      push("ends_at", fields.endsAt);
    }
    if (fields.location !== undefined) {
      push("location", fields.location);
    }
    if (fields.minutes !== undefined) {
      push("minutes", fields.minutes);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, meetingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MeetingsRow>(
      `UPDATE comms_meetings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
