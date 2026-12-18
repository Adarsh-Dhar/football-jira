import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReservationsRow {
  id: string;
  club_id: string;
  accommodation_id: string;
  trip_id: string | null;
  check_in: string;
  check_out: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  accommodation_name?: string | null;
}

export interface ReservationsListOptions {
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

export function toReservations(row: ReservationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    accommodationId: row.accommodation_id ?? undefined,
    tripId: row.trip_id ?? undefined,
    checkIn: row.check_in ?? undefined,
    checkOut: row.check_out ?? undefined,
    accommodationName: row.accommodation_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Reservations = ReturnType<typeof toReservations>;

export class ReservationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    accommodationId: string;
    tripId?: string;
    checkIn: string;
    checkOut: string;
  }): Promise<ReservationsRow> {
    const result = await this.db.query<ReservationsRow>(
      `INSERT INTO accom_reservations
         (club_id, accommodation_id, trip_id, check_in, check_out)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.accommodationId,
        input.tripId,
        input.checkIn,
        input.checkOut,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create reservations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    reservationsId: string,
  ): Promise<ReservationsRow | null> {
    const result = await this.db.query<ReservationsRow>(
      `SELECT r.*, a.name AS accommodation_name
       FROM accom_reservations r
       LEFT JOIN accom_accommodations a
             ON a.club_id = r.club_id AND a.id = r.accommodation_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, reservationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReservationsListOptions,
  ): Promise<{ rows: ReservationsRow[]; total: number }> {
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
      this.db.query<ReservationsRow>(
        `SELECT r.*, a.name AS accommodation_name
         FROM accom_reservations r
       LEFT JOIN accom_accommodations a
                      ON a.club_id = r.club_id AND a.id = r.accommodation_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_reservations r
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
    reservationsId: string,
    fields: {
      accommodationId?: string;
      tripId?: string;
      checkIn?: string;
      checkOut?: string;
      status?: string;
    },
  ): Promise<ReservationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reservationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.accommodationId !== undefined) {
      push("accommodation_id", fields.accommodationId);
    }
    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.checkIn !== undefined) {
      push("check_in", fields.checkIn);
    }
    if (fields.checkOut !== undefined) {
      push("check_out", fields.checkOut);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reservationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ReservationsRow>(
      `UPDATE accom_reservations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
