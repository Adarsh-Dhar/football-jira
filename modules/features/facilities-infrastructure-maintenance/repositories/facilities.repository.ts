import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FacilitiesRow {
  id: string;
  club_id: string;
  name: string;
  facility_type: string;
  location: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FacilitiesListOptions {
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

export function toFacilities(row: FacilitiesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    facilityType: row.facility_type ?? undefined,
    location: row.location ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Facilities = ReturnType<typeof toFacilities>;

export class FacilitiesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    facilityType: string;
    location?: string;
  }): Promise<FacilitiesRow> {
    const result = await this.db.query<FacilitiesRow>(
      `INSERT INTO fac_facilities
         (club_id, name, facility_type, location)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.facilityType,
        input.location,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create facilities record");
    }
    return row;
  }

  async findById(
    clubId: string,
    facilitiesId: string,
  ): Promise<FacilitiesRow | null> {
    const result = await this.db.query<FacilitiesRow>(
      `SELECT * FROM fac_facilities
       WHERE club_id = $1 AND id = $2`,
      [clubId, facilitiesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FacilitiesListOptions,
  ): Promise<{ rows: FacilitiesRow[]; total: number }> {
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
      this.db.query<FacilitiesRow>(
        `SELECT r.* FROM fac_facilities r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_facilities r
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
    facilitiesId: string,
    fields: {
      name?: string;
      facilityType?: string;
      location?: string;
      status?: string;
    },
  ): Promise<FacilitiesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, facilitiesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.facilityType !== undefined) {
      push("facility_type", fields.facilityType);
    }
    if (fields.location !== undefined) {
      push("location", fields.location);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, facilitiesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FacilitiesRow>(
      `UPDATE fac_facilities
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
