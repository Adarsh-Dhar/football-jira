import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SeasonsRow {
  id: string;
  club_id: string;
  title: string;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SeasonsListOptions {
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

export function toSeasons(row: SeasonsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Seasons = ReturnType<typeof toSeasons>;

export class SeasonsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<SeasonsRow> {
    const result = await this.db.query<SeasonsRow>(
      `INSERT INTO season_seasons
         (club_id, title, starts_on, ends_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create seasons record");
    }
    return row;
  }

  async findById(
    clubId: string,
    seasonsId: string,
  ): Promise<SeasonsRow | null> {
    const result = await this.db.query<SeasonsRow>(
      `SELECT * FROM season_seasons
       WHERE club_id = $1 AND id = $2`,
      [clubId, seasonsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SeasonsListOptions,
  ): Promise<{ rows: SeasonsRow[]; total: number }> {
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
      this.db.query<SeasonsRow>(
        `SELECT r.* FROM season_seasons r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_seasons r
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
    seasonsId: string,
    fields: {
      title?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<SeasonsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, seasonsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, seasonsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SeasonsRow>(
      `UPDATE season_seasons
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
