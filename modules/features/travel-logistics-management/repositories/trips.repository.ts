import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TripsRow {
  id: string;
  club_id: string;
  title: string;
  trip_type: string;
  departs_at: string;
  returns_at: string | null;
  destination: string | null;
  fixture_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TripsListOptions {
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

export function toTrips(row: TripsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    tripType: row.trip_type ?? undefined,
    departsAt: iso(row.departs_at) ?? undefined,
    returnsAt: iso(row.returns_at) ?? undefined,
    destination: row.destination ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Trips = ReturnType<typeof toTrips>;

export class TripsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    tripType: string;
    departsAt: string;
    returnsAt?: string;
    destination?: string;
    fixtureId?: string | null;
  }): Promise<TripsRow> {
    const result = await this.db.query<TripsRow>(
      `INSERT INTO logi_trips
         (club_id, title, trip_type, departs_at, returns_at, destination, fixture_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.tripType,
        input.departsAt,
        input.returnsAt,
        input.destination,
        input.fixtureId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create trips record");
    }
    return row;
  }

  async findById(
    clubId: string,
    tripsId: string,
  ): Promise<TripsRow | null> {
    const result = await this.db.query<TripsRow>(
      `SELECT * FROM logi_trips
       WHERE club_id = $1 AND id = $2`,
      [clubId, tripsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TripsListOptions,
  ): Promise<{ rows: TripsRow[]; total: number }> {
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
      this.db.query<TripsRow>(
        `SELECT r.* FROM logi_trips r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_trips r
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
    tripsId: string,
    fields: {
      title?: string;
      tripType?: string;
      departsAt?: string;
      returnsAt?: string;
      destination?: string;
      fixtureId?: string | null;
      status?: string;
    },
  ): Promise<TripsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, tripsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.tripType !== undefined) {
      push("trip_type", fields.tripType);
    }
    if (fields.departsAt !== undefined) {
      push("departs_at", fields.departsAt);
    }
    if (fields.returnsAt !== undefined) {
      push("returns_at", fields.returnsAt);
    }
    if (fields.destination !== undefined) {
      push("destination", fields.destination);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, tripsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TripsRow>(
      `UPDATE logi_trips
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
