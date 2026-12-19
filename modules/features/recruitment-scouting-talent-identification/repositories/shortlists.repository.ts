import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ShortlistsRow {
  id: string;
  club_id: string;
  title: string;
  position: string | null;
  requirements: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ShortlistsListOptions {
  status?: string;
  position?: string;
  search?: string;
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

export function toShortlists(row: ShortlistsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    position: row.position ?? undefined,
    requirements: row.requirements ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Shortlists = ReturnType<typeof toShortlists>;

export class ShortlistsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    position?: string;
    requirements?: string;
  }): Promise<ShortlistsRow> {
    const result = await this.db.query<ShortlistsRow>(
      `INSERT INTO recruit_shortlists
         (club_id, title, position, requirements)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.position,
        input.requirements,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create shortlists record");
    }
    return row;
  }

  async findById(
    clubId: string,
    shortlistsId: string,
  ): Promise<ShortlistsRow | null> {
    const result = await this.db.query<ShortlistsRow>(
      `SELECT * FROM recruit_shortlists
       WHERE club_id = $1 AND id = $2`,
      [clubId, shortlistsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ShortlistsListOptions,
  ): Promise<{ rows: ShortlistsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    if (options.position !== undefined) {
      conditions.push(`r.position ILIKE $${params.length + 1}`);
      params.push(options.position.replace(/[\\%_]/g, (c) => `\\${c}`));
    }
    if (options.search !== undefined && options.search !== "") {
      const escaped = options.search.replace(/[\\%_]/g, (c) => `\\${c}`);
      conditions.push(
        `(r.title ILIKE $${params.length + 1} OR r.position ILIKE $${params.length + 1} OR COALESCE(r.requirements, '') ILIKE $${params.length + 1})`,
      );
      params.push(`%${escaped}%`);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ShortlistsRow>(
        `SELECT r.* FROM recruit_shortlists r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_shortlists r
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
    shortlistsId: string,
    fields: {
      title?: string;
      position?: string;
      requirements?: string;
      status?: string;
    },
  ): Promise<ShortlistsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, shortlistsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.position !== undefined) {
      push("position", fields.position);
    }
    if (fields.requirements !== undefined) {
      push("requirements", fields.requirements);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, shortlistsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ShortlistsRow>(
      `UPDATE recruit_shortlists
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
