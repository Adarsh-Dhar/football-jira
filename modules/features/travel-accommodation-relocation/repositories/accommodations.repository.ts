import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AccommodationsRow {
  id: string;
  club_id: string;
  name: string;
  accommodation_type: string;
  address: string | null;
  city: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AccommodationsListOptions {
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

export function toAccommodations(row: AccommodationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    accommodationType: row.accommodation_type ?? undefined,
    address: row.address ?? undefined,
    city: row.city ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Accommodations = ReturnType<typeof toAccommodations>;

export class AccommodationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    accommodationType: string;
    address?: string;
    city?: string;
  }): Promise<AccommodationsRow> {
    const result = await this.db.query<AccommodationsRow>(
      `INSERT INTO accom_accommodations
         (club_id, name, accommodation_type, address, city)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.accommodationType,
        input.address,
        input.city,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create accommodations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    accommodationsId: string,
  ): Promise<AccommodationsRow | null> {
    const result = await this.db.query<AccommodationsRow>(
      `SELECT * FROM accom_accommodations
       WHERE club_id = $1 AND id = $2`,
      [clubId, accommodationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AccommodationsListOptions,
  ): Promise<{ rows: AccommodationsRow[]; total: number }> {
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
      this.db.query<AccommodationsRow>(
        `SELECT r.* FROM accom_accommodations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_accommodations r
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
    accommodationsId: string,
    fields: {
      name?: string;
      accommodationType?: string;
      address?: string;
      city?: string;
      status?: string;
    },
  ): Promise<AccommodationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, accommodationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.accommodationType !== undefined) {
      push("accommodation_type", fields.accommodationType);
    }
    if (fields.address !== undefined) {
      push("address", fields.address);
    }
    if (fields.city !== undefined) {
      push("city", fields.city);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, accommodationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AccommodationsRow>(
      `UPDATE accom_accommodations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
