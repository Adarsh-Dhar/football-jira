import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AccessPassesRow {
  id: string;
  club_id: string;
  title: string;
  holder_id: string | null;
  area: string | null;
  valid_from_at: string | null;
  valid_to_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface AccessPassesListOptions {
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

export function toAccessPasses(row: AccessPassesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    holderId: row.holder_id ?? undefined,
    area: row.area ?? undefined,
    validFromAt: iso(row.valid_from_at) ?? undefined,
    validToAt: iso(row.valid_to_at) ?? undefined,
    holderName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AccessPasses = ReturnType<typeof toAccessPasses>;

export class AccessPassesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    holderId?: string;
    area?: string;
    validFromAt?: string;
    validToAt?: string;
  }): Promise<AccessPassesRow> {
    const result = await this.db.query<AccessPassesRow>(
      `INSERT INTO sec_access_passes
         (club_id, title, holder_id, area, valid_from_at, valid_to_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.holderId,
        input.area,
        input.validFromAt,
        input.validToAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create access-passes record");
    }
    return row;
  }

  async findById(
    clubId: string,
    access_passesId: string,
  ): Promise<AccessPassesRow | null> {
    const result = await this.db.query<AccessPassesRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM sec_access_passes r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.holder_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, access_passesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AccessPassesListOptions,
  ): Promise<{ rows: AccessPassesRow[]; total: number }> {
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
      this.db.query<AccessPassesRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM sec_access_passes r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.holder_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_access_passes r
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
    access_passesId: string,
    fields: {
      title?: string;
      holderId?: string;
      area?: string;
      validFromAt?: string;
      validToAt?: string;
      status?: string;
    },
  ): Promise<AccessPassesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, access_passesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.holderId !== undefined) {
      push("holder_id", fields.holderId);
    }
    if (fields.area !== undefined) {
      push("area", fields.area);
    }
    if (fields.validFromAt !== undefined) {
      push("valid_from_at", fields.validFromAt);
    }
    if (fields.validToAt !== undefined) {
      push("valid_to_at", fields.validToAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, access_passesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AccessPassesRow>(
      `UPDATE sec_access_passes
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
