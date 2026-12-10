import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FamilyTravelRow {
  id: string;
  club_id: string;
  person_id: string;
  family_member_name: string;
  trip_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FamilyTravelListOptions {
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

export function toFamilyTravel(row: FamilyTravelRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personId: row.person_id ?? undefined,
    familyMemberName: row.family_member_name ?? undefined,
    tripId: row.trip_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FamilyTravel = ReturnType<typeof toFamilyTravel>;

export class FamilyTravelRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personId: string;
    familyMemberName: string;
    tripId?: string;
  }): Promise<FamilyTravelRow> {
    const result = await this.db.query<FamilyTravelRow>(
      `INSERT INTO accom_family_travel
         (club_id, person_id, family_member_name, trip_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.personId,
        input.familyMemberName,
        input.tripId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create family-travel record");
    }
    return row;
  }

  async findById(
    clubId: string,
    family_travelId: string,
  ): Promise<FamilyTravelRow | null> {
    const result = await this.db.query<FamilyTravelRow>(
      `SELECT * FROM accom_family_travel
       WHERE club_id = $1 AND id = $2`,
      [clubId, family_travelId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FamilyTravelListOptions,
  ): Promise<{ rows: FamilyTravelRow[]; total: number }> {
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
      this.db.query<FamilyTravelRow>(
        `SELECT r.* FROM accom_family_travel r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_family_travel r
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
    family_travelId: string,
    fields: {
      personId?: string;
      familyMemberName?: string;
      tripId?: string;
      status?: string;
    },
  ): Promise<FamilyTravelRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, family_travelId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.familyMemberName !== undefined) {
      push("family_member_name", fields.familyMemberName);
    }
    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, family_travelId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FamilyTravelRow>(
      `UPDATE accom_family_travel
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
