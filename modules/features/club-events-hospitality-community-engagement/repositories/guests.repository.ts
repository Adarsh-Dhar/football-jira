import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface GuestsRow {
  id: string;
  club_id: string;
  event_id: string;
  guest_name: string;
  organisation: string | null;
  invited_by: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface GuestsListOptions {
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

export function toGuests(row: GuestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    guestName: row.guest_name ?? undefined,
    organisation: row.organisation ?? undefined,
    invitedBy: row.invited_by ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Guests = ReturnType<typeof toGuests>;

export class GuestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    guestName: string;
    organisation?: string;
    invitedBy?: string;
  }): Promise<GuestsRow> {
    const result = await this.db.query<GuestsRow>(
      `INSERT INTO cevent_guests
         (club_id, event_id, guest_name, organisation, invited_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.guestName,
        input.organisation,
        input.invitedBy,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create guests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    guestsId: string,
  ): Promise<GuestsRow | null> {
    const result = await this.db.query<GuestsRow>(
      `SELECT * FROM cevent_guests
       WHERE club_id = $1 AND id = $2`,
      [clubId, guestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: GuestsListOptions,
  ): Promise<{ rows: GuestsRow[]; total: number }> {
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
      this.db.query<GuestsRow>(
        `SELECT r.* FROM cevent_guests r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_guests r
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
    guestsId: string,
    fields: {
      eventId?: string;
      guestName?: string;
      organisation?: string;
      invitedBy?: string;
      status?: string;
    },
  ): Promise<GuestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, guestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.guestName !== undefined) {
      push("guest_name", fields.guestName);
    }
    if (fields.organisation !== undefined) {
      push("organisation", fields.organisation);
    }
    if (fields.invitedBy !== undefined) {
      push("invited_by", fields.invitedBy);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, guestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<GuestsRow>(
      `UPDATE cevent_guests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
