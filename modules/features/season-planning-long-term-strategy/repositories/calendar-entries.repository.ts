import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CalendarEntriesRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  entry_type: string | null;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CalendarEntriesListOptions {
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

export function toCalendarEntries(row: CalendarEntriesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    entryType: row.entry_type ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CalendarEntries = ReturnType<typeof toCalendarEntries>;

export class CalendarEntriesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    entryType?: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<CalendarEntriesRow> {
    const result = await this.db.query<CalendarEntriesRow>(
      `INSERT INTO season_calendar_entries
         (club_id, title, season_id, entry_type, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.entryType,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create calendar-entries record");
    }
    return row;
  }

  async findById(
    clubId: string,
    calendar_entriesId: string,
  ): Promise<CalendarEntriesRow | null> {
    const result = await this.db.query<CalendarEntriesRow>(
      `SELECT * FROM season_calendar_entries
       WHERE club_id = $1 AND id = $2`,
      [clubId, calendar_entriesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CalendarEntriesListOptions,
  ): Promise<{ rows: CalendarEntriesRow[]; total: number }> {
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
      this.db.query<CalendarEntriesRow>(
        `SELECT r.* FROM season_calendar_entries r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_calendar_entries r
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
    calendar_entriesId: string,
    fields: {
      title?: string;
      seasonId?: string;
      entryType?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<CalendarEntriesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, calendar_entriesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.seasonId !== undefined) {
      push("season_id", fields.seasonId);
    }
    if (fields.entryType !== undefined) {
      push("entry_type", fields.entryType);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, calendar_entriesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CalendarEntriesRow>(
      `UPDATE season_calendar_entries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
