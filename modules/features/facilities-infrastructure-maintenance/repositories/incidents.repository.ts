import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface IncidentsRow {
  id: string;
  club_id: string;
  facility_id: string | null;
  title: string;
  description: string | null;
  occurred_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface IncidentsListOptions {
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

export function toIncidents(row: IncidentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    facilityId: row.facility_id ?? undefined,
    title: row.title ?? undefined,
    description: row.description ?? undefined,
    occurredAt: iso(row.occurred_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Incidents = ReturnType<typeof toIncidents>;

export class IncidentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    facilityId?: string;
    title: string;
    description?: string;
    occurredAt?: string;
  }): Promise<IncidentsRow> {
    const result = await this.db.query<IncidentsRow>(
      `INSERT INTO fac_incidents
         (club_id, facility_id, title, description, occurred_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.title,
        input.description,
        input.occurredAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create incidents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    incidentsId: string,
  ): Promise<IncidentsRow | null> {
    const result = await this.db.query<IncidentsRow>(
      `SELECT * FROM fac_incidents
       WHERE club_id = $1 AND id = $2`,
      [clubId, incidentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: IncidentsListOptions,
  ): Promise<{ rows: IncidentsRow[]; total: number }> {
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
      this.db.query<IncidentsRow>(
        `SELECT r.* FROM fac_incidents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_incidents r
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
    incidentsId: string,
    fields: {
      facilityId?: string;
      title?: string;
      description?: string;
      occurredAt?: string;
      status?: string;
    },
  ): Promise<IncidentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, incidentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.occurredAt !== undefined) {
      push("occurred_at", fields.occurredAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, incidentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<IncidentsRow>(
      `UPDATE fac_incidents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
