import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RegistrationsRow {
  id: string;
  club_id: string;
  event_id: string;
  attendee_name: string;
  attendee_type: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RegistrationsListOptions {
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

export function toRegistrations(row: RegistrationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    attendeeName: row.attendee_name ?? undefined,
    attendeeType: row.attendee_type ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Registrations = ReturnType<typeof toRegistrations>;

export class RegistrationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    attendeeName: string;
    attendeeType?: string;
  }): Promise<RegistrationsRow> {
    const result = await this.db.query<RegistrationsRow>(
      `INSERT INTO cevent_registrations
         (club_id, event_id, attendee_name, attendee_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.attendeeName,
        input.attendeeType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create registrations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    registrationsId: string,
  ): Promise<RegistrationsRow | null> {
    const result = await this.db.query<RegistrationsRow>(
      `SELECT * FROM cevent_registrations
       WHERE club_id = $1 AND id = $2`,
      [clubId, registrationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RegistrationsListOptions,
  ): Promise<{ rows: RegistrationsRow[]; total: number }> {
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
      this.db.query<RegistrationsRow>(
        `SELECT r.* FROM cevent_registrations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_registrations r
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
    registrationsId: string,
    fields: {
      eventId?: string;
      attendeeName?: string;
      attendeeType?: string;
      status?: string;
    },
  ): Promise<RegistrationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, registrationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.attendeeName !== undefined) {
      push("attendee_name", fields.attendeeName);
    }
    if (fields.attendeeType !== undefined) {
      push("attendee_type", fields.attendeeType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, registrationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RegistrationsRow>(
      `UPDATE cevent_registrations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
