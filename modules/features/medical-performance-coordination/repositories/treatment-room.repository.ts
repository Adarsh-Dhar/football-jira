import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TreatmentRoomRow {
  id: string;
  club_id: string;
  room: string;
  starts_at: string | Date;
  ends_at: string | Date;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TreatmentRoomListOptions {
  status?: string;
  room?: string;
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

export function toTreatmentRoomBooking(row: TreatmentRoomRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    room: row.room,
    startsAt: iso(row.starts_at),
    endsAt: iso(row.ends_at),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TreatmentRoomBooking = ReturnType<
  typeof toTreatmentRoomBooking
>;

export class TreatmentRoomRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    room: string;
    startsAt: string;
    endsAt: string;
  }): Promise<TreatmentRoomRow> {
    const result = await this.db.query<TreatmentRoomRow>(
      `INSERT INTO medp_treatment_rooms
         (club_id, room, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.clubId, input.room, input.startsAt, input.endsAt],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create treatment room booking");
    }
    return row;
  }

  async findById(
    clubId: string,
    bookingId: string,
  ): Promise<TreatmentRoomRow | null> {
    const result = await this.db.query<TreatmentRoomRow>(
      `SELECT * FROM medp_treatment_rooms
       WHERE club_id = $1 AND id = $2`,
      [clubId, bookingId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Booked (non-released) bookings for the same room that
   * overlap the requested window. Used to enforce the
   * no-double-booking invariant.
   */
  async findOverlapping(
    clubId: string,
    room: string,
    startsAt: string,
    endsAt: string,
    excludeId?: string,
  ): Promise<TreatmentRoomRow[]> {
    const params: unknown[] = [clubId, room, startsAt, endsAt];
    let extra = "";
    if (excludeId) {
      params.push(excludeId);
      extra = ` AND id <> $${params.length}`;
    }

    const result = await this.db.query<TreatmentRoomRow>(
      `SELECT * FROM medp_treatment_rooms
       WHERE club_id = $1
         AND room = $2
         AND status = 'booked'
         AND starts_at < $4
         AND ends_at > $3${extra}
       ORDER BY starts_at`,
      params,
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: TreatmentRoomListOptions,
  ): Promise<{ rows: TreatmentRoomRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.room) {
      add("room = ?", options.room);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TreatmentRoomRow>(
        `SELECT * FROM medp_treatment_rooms
         WHERE ${where}
         ORDER BY starts_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_treatment_rooms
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
    bookingId: string,
    fields: {
      room?: string;
      startsAt?: string;
      endsAt?: string;
      status?: string;
    },
  ): Promise<TreatmentRoomRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, bookingId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.room !== undefined) {
      push("room", fields.room);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.endsAt !== undefined) {
      push("ends_at", fields.endsAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, bookingId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TreatmentRoomRow>(
      `UPDATE medp_treatment_rooms
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
