import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AccreditationsRow {
  id: string;
  club_id: string;
  title: string;
  outlet: string | null;
  fixture_id: string | null;
  applicant: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AccreditationsListOptions {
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

export function toAccreditations(row: AccreditationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    outlet: row.outlet ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    applicant: row.applicant ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Accreditations = ReturnType<typeof toAccreditations>;

export class AccreditationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    outlet?: string;
    fixtureId?: string;
    applicant?: string;
  }): Promise<AccreditationsRow> {
    const result = await this.db.query<AccreditationsRow>(
      `INSERT INTO media_accreditations
         (club_id, title, outlet, fixture_id, applicant)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.outlet,
        input.fixtureId,
        input.applicant,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create accreditations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    accreditationsId: string,
  ): Promise<AccreditationsRow | null> {
    const result = await this.db.query<AccreditationsRow>(
      `SELECT * FROM media_accreditations
       WHERE club_id = $1 AND id = $2`,
      [clubId, accreditationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AccreditationsListOptions,
  ): Promise<{ rows: AccreditationsRow[]; total: number }> {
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
      this.db.query<AccreditationsRow>(
        `SELECT r.* FROM media_accreditations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM media_accreditations r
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
    accreditationsId: string,
    fields: {
      title?: string;
      outlet?: string;
      fixtureId?: string;
      applicant?: string;
      status?: string;
    },
  ): Promise<AccreditationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, accreditationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.outlet !== undefined) {
      push("outlet", fields.outlet);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.applicant !== undefined) {
      push("applicant", fields.applicant);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, accreditationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AccreditationsRow>(
      `UPDATE media_accreditations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
