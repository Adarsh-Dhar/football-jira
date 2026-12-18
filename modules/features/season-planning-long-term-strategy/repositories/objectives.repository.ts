import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ObjectivesRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  department_id: string | null;
  owner_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  owner_name?: string | null;
}

export interface ObjectivesListOptions {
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

export function toObjectives(row: ObjectivesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    ownerName: row.owner_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Objectives = ReturnType<typeof toObjectives>;

export class ObjectivesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    departmentId?: string;
    ownerId?: string;
  }): Promise<ObjectivesRow> {
    const result = await this.db.query<ObjectivesRow>(
      `INSERT INTO season_objectives
         (club_id, title, season_id, department_id, owner_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.departmentId,
        input.ownerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create objectives record");
    }
    return row;
  }

  async findById(
    clubId: string,
    objectivesId: string,
  ): Promise<ObjectivesRow | null> {
    const result = await this.db.query<ObjectivesRow>(
      `SELECT r.*, s.full_name AS owner_name
       FROM season_objectives r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.owner_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, objectivesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ObjectivesListOptions,
  ): Promise<{ rows: ObjectivesRow[]; total: number }> {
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
      this.db.query<ObjectivesRow>(
        `SELECT r.*, s.full_name AS owner_name
         FROM season_objectives r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.owner_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_objectives r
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
    objectivesId: string,
    fields: {
      title?: string;
      seasonId?: string;
      departmentId?: string;
      ownerId?: string;
      status?: string;
    },
  ): Promise<ObjectivesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, objectivesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.seasonId !== undefined) {
      push("season_id", fields.seasonId);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, objectivesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ObjectivesRow>(
      `UPDATE season_objectives
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
