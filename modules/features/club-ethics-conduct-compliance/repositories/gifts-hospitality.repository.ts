import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface GiftsHospitalityRow {
  id: string;
  club_id: string;
  giver: string;
  recipient_id: string;
  value_estimate: number | null;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface GiftsHospitalityListOptions {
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

export function toGiftsHospitality(row: GiftsHospitalityRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    giver: row.giver ?? undefined,
    recipientId: row.recipient_id ?? undefined,
    valueEstimate: row.value_estimate == null ? undefined : Number(row.value_estimate),
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type GiftsHospitality = ReturnType<typeof toGiftsHospitality>;

export class GiftsHospitalityRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    giver: string;
    recipientId: string;
    valueEstimate?: number;
    description?: string;
  }): Promise<GiftsHospitalityRow> {
    const result = await this.db.query<GiftsHospitalityRow>(
      `INSERT INTO ethics_gifts_hospitality
         (club_id, giver, recipient_id, value_estimate, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.giver,
        input.recipientId,
        input.valueEstimate,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create gifts-hospitality record");
    }
    return row;
  }

  async findById(
    clubId: string,
    gifts_hospitalityId: string,
  ): Promise<GiftsHospitalityRow | null> {
    const result = await this.db.query<GiftsHospitalityRow>(
      `SELECT * FROM ethics_gifts_hospitality
       WHERE club_id = $1 AND id = $2`,
      [clubId, gifts_hospitalityId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: GiftsHospitalityListOptions,
  ): Promise<{ rows: GiftsHospitalityRow[]; total: number }> {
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
      this.db.query<GiftsHospitalityRow>(
        `SELECT r.* FROM ethics_gifts_hospitality r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_gifts_hospitality r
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
    gifts_hospitalityId: string,
    fields: {
      giver?: string;
      recipientId?: string;
      valueEstimate?: number;
      description?: string;
      status?: string;
    },
  ): Promise<GiftsHospitalityRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, gifts_hospitalityId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.giver !== undefined) {
      push("giver", fields.giver);
    }
    if (fields.recipientId !== undefined) {
      push("recipient_id", fields.recipientId);
    }
    if (fields.valueEstimate !== undefined) {
      push("value_estimate", fields.valueEstimate);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, gifts_hospitalityId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<GiftsHospitalityRow>(
      `UPDATE ethics_gifts_hospitality
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
