import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EventsRow {
  id: string;
  club_id: string;
  title: string;
  event_type: string;
  starts_at: string;
  venue: string | null;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EventsListOptions {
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

export function toEvents(row: EventsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    eventType: row.event_type ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    venue: row.venue ?? undefined,
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Events = ReturnType<typeof toEvents>;

export class EventsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    eventType: string;
    startsAt: string;
    venue?: string;
    description?: string;
  }): Promise<EventsRow> {
    const result = await this.db.query<EventsRow>(
      `INSERT INTO cevent_events
         (club_id, title, event_type, starts_at, venue, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.eventType,
        input.startsAt,
        input.venue,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create events record");
    }
    return row;
  }

  async findById(
    clubId: string,
    eventsId: string,
  ): Promise<EventsRow | null> {
    const result = await this.db.query<EventsRow>(
      `SELECT * FROM cevent_events
       WHERE club_id = $1 AND id = $2`,
      [clubId, eventsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EventsListOptions,
  ): Promise<{ rows: EventsRow[]; total: number }> {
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
      this.db.query<EventsRow>(
        `SELECT r.* FROM cevent_events r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_events r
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
    eventsId: string,
    fields: {
      title?: string;
      eventType?: string;
      startsAt?: string;
      venue?: string;
      description?: string;
      status?: string;
    },
  ): Promise<EventsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, eventsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.eventType !== undefined) {
      push("event_type", fields.eventType);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.venue !== undefined) {
      push("venue", fields.venue);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, eventsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EventsRow>(
      `UPDATE cevent_events
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
