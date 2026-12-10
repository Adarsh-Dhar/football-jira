import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InitiativesRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  owner_id: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface InitiativesListOptions {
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

export function toInitiatives(row: InitiativesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Initiatives = ReturnType<typeof toInitiatives>;

export class InitiativesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    ownerId?: string;
    dueOn?: string;
  }): Promise<InitiativesRow> {
    const result = await this.db.query<InitiativesRow>(
      `INSERT INTO season_initiatives
         (club_id, title, season_id, owner_id, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.ownerId,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create initiatives record");
    }
    return row;
  }

  async findById(
    clubId: string,
    initiativesId: string,
  ): Promise<InitiativesRow | null> {
    const result = await this.db.query<InitiativesRow>(
      `SELECT * FROM season_initiatives
       WHERE club_id = $1 AND id = $2`,
      [clubId, initiativesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InitiativesListOptions,
  ): Promise<{ rows: InitiativesRow[]; total: number }> {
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
      this.db.query<InitiativesRow>(
        `SELECT r.* FROM season_initiatives r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_initiatives r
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
    initiativesId: string,
    fields: {
      title?: string;
      seasonId?: string;
      ownerId?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<InitiativesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, initiativesId];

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
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, initiativesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InitiativesRow>(
      `UPDATE season_initiatives
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
