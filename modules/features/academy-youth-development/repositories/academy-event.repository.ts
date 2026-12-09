import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface AcademyEventRow {
  id: string;
  club_id: string;
  title: string;
  description: string | null;
  event_type: string;
  location: string | null;
  starts_at: string | Date;
  ends_at: string | Date;
  capacity: number | null;
  status: string;
  registration_required: boolean;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EventParticipantRow {
  id: string;
  club_id: string;
  event_id: string;
  participant_type: string;
  participant_id: string | null;
  display_name: string | null;
  rsvp_status: string;
  checked_in_at: string | Date | null;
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

export function toAcademyEvent(row: AcademyEventRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    description: row.description ?? undefined,
    type: row.event_type,
    location: row.location ?? undefined,
    startsAt: iso(row.starts_at),
    endsAt: iso(row.ends_at),
    capacity: row.capacity ?? undefined,
    status: row.status,
    registrationRequired: row.registration_required,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AcademyEvent = ReturnType<typeof toAcademyEvent>;

export function toEventParticipant(row: EventParticipantRow) {
  return {
    id: row.id,
    eventId: row.event_id,
    participantType: row.participant_type,
    participantId: row.participant_id ?? undefined,
    displayName: row.display_name ?? undefined,
    rsvpStatus: row.rsvp_status,
    checkedInAt: iso(row.checked_in_at) ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export type EventParticipant = ReturnType<typeof toEventParticipant>;

export interface EventListOptions {
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

export class AcademyEventRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    type: string;
    description?: string;
    location?: string;
    startsAt: string;
    endsAt: string;
    capacity?: number;
    createdBy?: string;
  }): Promise<AcademyEventRow> {
    const result = await this.db.query<AcademyEventRow>(
      `INSERT INTO academy_events
         (club_id, title, description, event_type, location,
          starts_at, ends_at, capacity, created_by)
       VALUES ($1, $2, $3, $4, $5,
               $6::timestamptz, $7::timestamptz, $8, $9)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.description ?? null,
        input.type,
        input.location ?? null,
        input.startsAt,
        input.endsAt,
        input.capacity ?? null,
        input.createdBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create event");
    }
    return row;
  }

  async findById(
    clubId: string,
    eventId: string,
  ): Promise<AcademyEventRow | null> {
    const result = await this.db.query<AcademyEventRow>(
      `SELECT * FROM academy_events
       WHERE club_id = $1 AND id = $2`,
      [clubId, eventId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EventListOptions,
  ): Promise<{ rows: AcademyEventRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.type) {
      add("event_type = ?", options.type);
    }
    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.from) {
      add("starts_at >= ?::date", options.from);
    }
    if (options.to) {
      add("starts_at < (?::date + interval '1 day')", options.to);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AcademyEventRow>(
        `SELECT * FROM academy_events
         WHERE ${where}
         ORDER BY starts_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM academy_events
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
      description?: string | null;
      type?: string;
      location?: string | null;
      startsAt?: string;
      endsAt?: string;
      capacity?: number | null;
      status?: string;
    },
  ): Promise<AcademyEventRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, eventId];

    const columns: Record<string, string> = {
      title: "title",
      description: "description",
      type: "event_type",
      location: "location",
      startsAt: "starts_at",
      endsAt: "ends_at",
      capacity: "capacity",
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

    const result = await this.db.query<AcademyEventRow>(
      `UPDATE academy_events
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addParticipant(input: {
    clubId: string;
    eventId: string;
    participantType: string;
    participantId?: string;
    displayName?: string;
  }): Promise<EventParticipantRow> {
    const result = await this.db.query<EventParticipantRow>(
      `INSERT INTO event_participants
         (club_id, event_id, participant_type,
          participant_id, display_name)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (event_id, participant_type, participant_id)
         DO UPDATE SET display_name = EXCLUDED.display_name,
                       updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.participantType,
        input.participantId ?? null,
        input.displayName ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to register participant");
    }
    return row;
  }

  async listParticipants(
    clubId: string,
    eventId: string,
  ): Promise<EventParticipantRow[]> {
    const result = await this.db.query<EventParticipantRow>(
      `SELECT * FROM event_participants
       WHERE club_id = $1 AND event_id = $2
       ORDER BY created_at`,
      [clubId, eventId],
    );
    return result.rows;
  }

  async removeParticipant(
    clubId: string,
    eventId: string,
    participantId: string,
  ): Promise<boolean> {
    const result = await this.db.query(
      `DELETE FROM event_participants
       WHERE club_id = $1 AND event_id = $2 AND id = $3`,
      [clubId, eventId, participantId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async countParticipants(
    clubId: string,
    eventId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM event_participants
       WHERE club_id = $1 AND event_id = $2`,
      [clubId, eventId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
