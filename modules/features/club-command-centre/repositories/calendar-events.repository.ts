import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CalendarEventRow {
  id: string;
  club_id: string;
  title: string;
  starts_at: string | Date;
  ends_at: string | Date | null;
  module_ref: string | null;
  location: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toCalendarEvent(row: CalendarEventRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    startsAt: iso(row.starts_at),
    endsAt: iso(row.ends_at) ?? undefined,
    moduleRef: row.module_ref ?? undefined,
    location: row.location ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CalendarEvent = ReturnType<typeof toCalendarEvent>;

export interface CalendarEventListOptions {
  status?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export class CalendarEventRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    startsAt: string;
    endsAt?: string;
    moduleRef?: string;
    location?: string;
  }): Promise<CalendarEventRow> {
    const result = await this.db.query<CalendarEventRow>(
      `INSERT INTO cmd_calendar_events
         (club_id, title, starts_at, ends_at, module_ref, location)
       VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.startsAt,
        input.endsAt ?? null,
        input.moduleRef ?? null,
        input.location ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create calendar event");
    }
    return row;
  }

  async findById(
    clubId: string,
    eventId: string,
  ): Promise<CalendarEventRow | null> {
    const result = await this.db.query<CalendarEventRow>(
      `SELECT * FROM cmd_calendar_events
       WHERE club_id = $1 AND id = $2`,
      [clubId, eventId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CalendarEventListOptions,
  ): Promise<{ rows: CalendarEventRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.from) {
      add("starts_at >= ?::timestamptz", options.from);
    }
    if (options.to) {
      add(
        "starts_at < (?::timestamptz + interval '1 day')",
        options.to,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CalendarEventRow>(
        `SELECT * FROM cmd_calendar_events
         WHERE ${where}
         ORDER BY starts_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_calendar_events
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
    eventId: string,
    fields: {
      title?: string;
      startsAt?: string;
      endsAt?: string | null;
      moduleRef?: string | null;
      location?: string | null;
      status?: string;
    },
  ): Promise<CalendarEventRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, eventId];

    const columns: Record<string, string> = {
      title: "title",
      startsAt: "starts_at",
      endsAt: "ends_at",
      moduleRef: "module_ref",
      location: "location",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "starts_at" || column === "ends_at"
            ? `${column} = $${params.length}::timestamptz`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, eventId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CalendarEventRow>(
      `UPDATE cmd_calendar_events
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
