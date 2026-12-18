import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ItinerariesRow {
  id: string;
  club_id: string;
  trip_id: string;
  title: string;
  items: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  trip_name?: string | null;
}

export interface ItinerariesListOptions {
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

export function toItineraries(row: ItinerariesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    title: row.title ?? undefined,
    items: row.items ?? undefined,
    tripName: row.trip_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Itineraries = ReturnType<typeof toItineraries>;

export class ItinerariesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    title: string;
    items?: string;
  }): Promise<ItinerariesRow> {
    const result = await this.db.query<ItinerariesRow>(
      `INSERT INTO logi_itineraries
         (club_id, trip_id, title, items)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.title,
        input.items,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create itineraries record");
    }
    return row;
  }

  async findById(
    clubId: string,
    itinerariesId: string,
  ): Promise<ItinerariesRow | null> {
    const result = await this.db.query<ItinerariesRow>(
      `SELECT r.*, t.title AS trip_name
       FROM logi_itineraries r
       LEFT JOIN logi_trips t
             ON t.club_id = r.club_id AND t.id = r.trip_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, itinerariesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ItinerariesListOptions,
  ): Promise<{ rows: ItinerariesRow[]; total: number }> {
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
      this.db.query<ItinerariesRow>(
        `SELECT r.*, t.title AS trip_name
         FROM logi_itineraries r
       LEFT JOIN logi_trips t
                      ON t.club_id = r.club_id AND t.id = r.trip_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_itineraries r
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
    itinerariesId: string,
    fields: {
      tripId?: string;
      title?: string;
      items?: string;
      status?: string;
    },
  ): Promise<ItinerariesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, itinerariesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.items !== undefined) {
      push("items", fields.items);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, itinerariesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ItinerariesRow>(
      `UPDATE logi_itineraries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
