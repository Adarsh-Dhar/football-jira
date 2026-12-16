import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BriefingsRow {
  id: string;
  club_id: string;
  title: string;
  period_on: string | null;
  storage_key: string | null;
  content: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BriefingsListOptions {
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

export function toBriefings(row: BriefingsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    periodOn: row.period_on ?? undefined,
    storageKey: row.storage_key ?? undefined,
    content: row.content ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Briefings = ReturnType<typeof toBriefings>;

export class BriefingsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    periodOn?: string;
    storageKey?: string;
    content?: string;
    status?: string;
  }): Promise<BriefingsRow> {
    const result = await this.db.query<BriefingsRow>(
      `INSERT INTO aiops_briefings
         (club_id, title, period_on, storage_key, content, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.periodOn,
        input.storageKey,
        input.content,
        input.status ?? "requested",
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create briefings record");
    }
    return row;
  }

  async findById(
    clubId: string,
    briefingsId: string,
  ): Promise<BriefingsRow | null> {
    const result = await this.db.query<BriefingsRow>(
      `SELECT * FROM aiops_briefings
       WHERE club_id = $1 AND id = $2`,
      [clubId, briefingsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BriefingsListOptions,
  ): Promise<{ rows: BriefingsRow[]; total: number }> {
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
      this.db.query<BriefingsRow>(
        `SELECT r.* FROM aiops_briefings r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM aiops_briefings r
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
    briefingsId: string,
    fields: {
      title?: string;
      periodOn?: string;
      storageKey?: string;
      content?: string;
      status?: string;
    },
  ): Promise<BriefingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, briefingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.periodOn !== undefined) {
      push("period_on", fields.periodOn);
    }
    if (fields.storageKey !== undefined) {
      push("storage_key", fields.storageKey);
    }
    if (fields.content !== undefined) {
      push("content", fields.content);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, briefingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BriefingsRow>(
      `UPDATE aiops_briefings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
