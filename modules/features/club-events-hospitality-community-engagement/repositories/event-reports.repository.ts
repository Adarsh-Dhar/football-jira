import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EventReportsRow {
  id: string;
  club_id: string;
  event_id: string;
  title: string;
  summary: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EventReportsListOptions {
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

export function toEventReports(row: EventReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    title: row.title ?? undefined,
    summary: row.summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EventReports = ReturnType<typeof toEventReports>;

export class EventReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    title: string;
    summary?: string;
  }): Promise<EventReportsRow> {
    const result = await this.db.query<EventReportsRow>(
      `INSERT INTO cevent_event_reports
         (club_id, event_id, title, summary)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.title,
        input.summary,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create event-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    event_reportsId: string,
  ): Promise<EventReportsRow | null> {
    const result = await this.db.query<EventReportsRow>(
      `SELECT * FROM cevent_event_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, event_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EventReportsListOptions,
  ): Promise<{ rows: EventReportsRow[]; total: number }> {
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
      this.db.query<EventReportsRow>(
        `SELECT r.* FROM cevent_event_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_event_reports r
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
    event_reportsId: string,
    fields: {
      eventId?: string;
      title?: string;
      summary?: string;
      status?: string;
    },
  ): Promise<EventReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, event_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, event_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EventReportsRow>(
      `UPDATE cevent_event_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
