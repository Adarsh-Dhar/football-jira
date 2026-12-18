import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BookingsRow {
  id: string;
  club_id: string;
  facility_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  facility_name?: string | null;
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
    facilityId: row.facility_id ?? undefined,
    title: row.title ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    endsAt: iso(row.ends_at) ?? undefined,
    facilityName: row.facility_name ?? undefined,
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
    facilityId: string;
    title: string;
    startsAt: string;
    endsAt: string;
  }): Promise<BookingsRow> {
    const result = await this.db.query<BookingsRow>(
      `INSERT INTO fac_bookings
         (club_id, facility_id, title, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.title,
        input.startsAt,
        input.endsAt,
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
      `SELECT r.*, fc.name AS facility_name
       FROM fac_bookings r
       LEFT JOIN fac_facilities fc
             ON fc.club_id = r.club_id AND fc.id = r.facility_id
       WHERE r.club_id = $1 AND r.id = $2`,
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
        `SELECT r.*, fc.name AS facility_name
         FROM fac_bookings r
       LEFT JOIN fac_facilities fc
                      ON fc.club_id = r.club_id AND fc.id = r.facility_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_bookings r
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
      facilityId?: string;
      title?: string;
      startsAt?: string;
      endsAt?: string;
      status?: string;
    },
  ): Promise<BookingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, bookingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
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
      return this.findById(clubId, bookingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BookingsRow>(
      `UPDATE fac_bookings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
