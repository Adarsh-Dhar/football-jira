import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BookingsRow {
  id: string;
  club_id: string;
  trip_id: string;
  booking_type: string;
  provider: string | null;
  reference: string | null;
  starts_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BookingsListOptions {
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

export function toBookings(row: BookingsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    bookingType: row.booking_type ?? undefined,
    provider: row.provider ?? undefined,
    reference: row.reference ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Bookings = ReturnType<typeof toBookings>;

export class BookingsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    bookingType: string;
    provider?: string;
    reference?: string;
    startsAt?: string;
  }): Promise<BookingsRow> {
    const result = await this.db.query<BookingsRow>(
      `INSERT INTO logi_bookings
         (club_id, trip_id, booking_type, provider, reference, starts_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.bookingType,
        input.provider,
        input.reference,
        input.startsAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create bookings record");
    }
    return row;
  }

  async findById(
    clubId: string,
    bookingsId: string,
  ): Promise<BookingsRow | null> {
    const result = await this.db.query<BookingsRow>(
      `SELECT * FROM logi_bookings
       WHERE club_id = $1 AND id = $2`,
      [clubId, bookingsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BookingsListOptions,
  ): Promise<{ rows: BookingsRow[]; total: number }> {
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
      this.db.query<BookingsRow>(
        `SELECT r.* FROM logi_bookings r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_bookings r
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
    bookingsId: string,
    fields: {
      tripId?: string;
      bookingType?: string;
      provider?: string;
      reference?: string;
      startsAt?: string;
      status?: string;
    },
  ): Promise<BookingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, bookingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.bookingType !== undefined) {
      push("booking_type", fields.bookingType);
    }
    if (fields.provider !== undefined) {
      push("provider", fields.provider);
    }
    if (fields.reference !== undefined) {
      push("reference", fields.reference);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, bookingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BookingsRow>(
      `UPDATE logi_bookings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
