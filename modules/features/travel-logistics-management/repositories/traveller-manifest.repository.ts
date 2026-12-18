import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TravellerManifestRow {
  id: string;
  club_id: string;
  trip_id: string;
  person_id: string;
  person_type: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  trip_name?: string | null;
  player_name?: string | null;
  staff_name?: string | null;
}

export interface TravellerManifestListOptions {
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

export function toTravellerManifest(row: TravellerManifestRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    personId: row.person_id ?? undefined,
    personType: row.person_type ?? undefined,
    tripName: row.trip_name ?? undefined,
    travellerName: row.player_name ?? row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TravellerManifest = ReturnType<typeof toTravellerManifest>;

export class TravellerManifestRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    personId: string;
    personType?: string;
  }): Promise<TravellerManifestRow> {
    const result = await this.db.query<TravellerManifestRow>(
      `INSERT INTO logi_traveller_manifest
         (club_id, trip_id, person_id, person_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.personId,
        input.personType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create traveller-manifest record");
    }
    return row;
  }

  async findById(
    clubId: string,
    traveller_manifestId: string,
  ): Promise<TravellerManifestRow | null> {
    const result = await this.db.query<TravellerManifestRow>(
      `SELECT r.*, t.title AS trip_name, p.full_name AS player_name, s.full_name AS staff_name
       FROM logi_traveller_manifest r
       LEFT JOIN logi_trips t
             ON t.club_id = r.club_id AND t.id = r.trip_id
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.person_id
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.person_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, traveller_manifestId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TravellerManifestListOptions,
  ): Promise<{ rows: TravellerManifestRow[]; total: number }> {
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
      this.db.query<TravellerManifestRow>(
        `SELECT r.*, t.title AS trip_name, p.full_name AS player_name, s.full_name AS staff_name
         FROM logi_traveller_manifest r
       LEFT JOIN logi_trips t
                      ON t.club_id = r.club_id AND t.id = r.trip_id
                LEFT JOIN squad_players p
                      ON p.club_id = r.club_id AND p.id = r.person_id
                LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.person_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_traveller_manifest r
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
    traveller_manifestId: string,
    fields: {
      tripId?: string;
      personId?: string;
      personType?: string;
      status?: string;
    },
  ): Promise<TravellerManifestRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, traveller_manifestId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.personType !== undefined) {
      push("person_type", fields.personType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, traveller_manifestId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TravellerManifestRow>(
      `UPDATE logi_traveller_manifest
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
