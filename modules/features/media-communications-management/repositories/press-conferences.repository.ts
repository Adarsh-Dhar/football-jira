import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PressConferencesRow {
  id: string;
  club_id: string;
  title: string;
  fixture_id: string | null;
  starts_at: string | null;
  spokesperson_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PressConferencesListOptions {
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

export function toPressConferences(row: PressConferencesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    spokespersonId: row.spokesperson_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PressConferences = ReturnType<typeof toPressConferences>;

export class PressConferencesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    fixtureId?: string;
    startsAt?: string;
    spokespersonId?: string;
  }): Promise<PressConferencesRow> {
    const result = await this.db.query<PressConferencesRow>(
      `INSERT INTO media_press_conferences
         (club_id, title, fixture_id, starts_at, spokesperson_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.fixtureId,
        input.startsAt,
        input.spokespersonId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create press-conferences record");
    }
    return row;
  }

  async findById(
    clubId: string,
    press_conferencesId: string,
  ): Promise<PressConferencesRow | null> {
    const result = await this.db.query<PressConferencesRow>(
      `SELECT * FROM media_press_conferences
       WHERE club_id = $1 AND id = $2`,
      [clubId, press_conferencesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PressConferencesListOptions,
  ): Promise<{ rows: PressConferencesRow[]; total: number }> {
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
      this.db.query<PressConferencesRow>(
        `SELECT r.* FROM media_press_conferences r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM media_press_conferences r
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
    press_conferencesId: string,
    fields: {
      title?: string;
      fixtureId?: string;
      startsAt?: string;
      spokespersonId?: string;
      status?: string;
    },
  ): Promise<PressConferencesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, press_conferencesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.spokespersonId !== undefined) {
      push("spokesperson_id", fields.spokespersonId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, press_conferencesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PressConferencesRow>(
      `UPDATE media_press_conferences
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
