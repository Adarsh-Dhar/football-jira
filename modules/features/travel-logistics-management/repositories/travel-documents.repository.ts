import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TravelDocumentsRow {
  id: string;
  club_id: string;
  trip_id: string;
  person_id: string;
  doc_type: string;
  expires_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  player_name?: string | null;
  staff_name?: string | null;
}

export interface TravelDocumentsListOptions {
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

export function toTravelDocuments(row: TravelDocumentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    personId: row.person_id ?? undefined,
    docType: row.doc_type ?? undefined,
    expiresOn: row.expires_on ?? undefined,
    travellerName: row.player_name ?? row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TravelDocuments = ReturnType<typeof toTravelDocuments>;

export class TravelDocumentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    personId: string;
    docType: string;
    expiresOn?: string;
  }): Promise<TravelDocumentsRow> {
    const result = await this.db.query<TravelDocumentsRow>(
      `INSERT INTO logi_travel_documents
         (club_id, trip_id, person_id, doc_type, expires_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.personId,
        input.docType,
        input.expiresOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create travel-documents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    travel_documentsId: string,
  ): Promise<TravelDocumentsRow | null> {
    const result = await this.db.query<TravelDocumentsRow>(
      `SELECT r.*, p.full_name AS player_name, s.full_name AS staff_name
       FROM logi_travel_documents r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.person_id
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.person_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, travel_documentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TravelDocumentsListOptions,
  ): Promise<{ rows: TravelDocumentsRow[]; total: number }> {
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
      this.db.query<TravelDocumentsRow>(
        `SELECT r.*, p.full_name AS player_name, s.full_name AS staff_name
         FROM logi_travel_documents r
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
        `SELECT COUNT(*)::text AS count FROM logi_travel_documents r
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
    travel_documentsId: string,
    fields: {
      tripId?: string;
      personId?: string;
      docType?: string;
      expiresOn?: string;
      status?: string;
    },
  ): Promise<TravelDocumentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, travel_documentsId];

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
    if (fields.docType !== undefined) {
      push("doc_type", fields.docType);
    }
    if (fields.expiresOn !== undefined) {
      push("expires_on", fields.expiresOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, travel_documentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TravelDocumentsRow>(
      `UPDATE logi_travel_documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
