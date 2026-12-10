import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RepairsRow {
  id: string;
  club_id: string;
  item_id: string;
  issue: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RepairsListOptions {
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

export function toRepairs(row: RepairsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    itemId: row.item_id ?? undefined,
    issue: row.issue ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Repairs = ReturnType<typeof toRepairs>;

export class RepairsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    itemId: string;
    issue: string;
  }): Promise<RepairsRow> {
    const result = await this.db.query<RepairsRow>(
      `INSERT INTO kit_repairs
         (club_id, item_id, issue)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.itemId,
        input.issue,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create repairs record");
    }
    return row;
  }

  async findById(
    clubId: string,
    repairsId: string,
  ): Promise<RepairsRow | null> {
    const result = await this.db.query<RepairsRow>(
      `SELECT * FROM kit_repairs
       WHERE club_id = $1 AND id = $2`,
      [clubId, repairsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RepairsListOptions,
  ): Promise<{ rows: RepairsRow[]; total: number }> {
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
      this.db.query<RepairsRow>(
        `SELECT r.* FROM kit_repairs r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_repairs r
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
    repairsId: string,
    fields: {
      itemId?: string;
      issue?: string;
      status?: string;
    },
  ): Promise<RepairsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, repairsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.itemId !== undefined) {
      push("item_id", fields.itemId);
    }
    if (fields.issue !== undefined) {
      push("issue", fields.issue);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, repairsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RepairsRow>(
      `UPDATE kit_repairs
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
