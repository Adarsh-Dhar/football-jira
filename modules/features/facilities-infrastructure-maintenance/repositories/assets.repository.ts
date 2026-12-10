import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AssetsRow {
  id: string;
  club_id: string;
  name: string;
  asset_tag: string | null;
  category: string | null;
  location: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AssetsListOptions {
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

export function toAssets(row: AssetsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    assetTag: row.asset_tag ?? undefined,
    category: row.category ?? undefined,
    location: row.location ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Assets = ReturnType<typeof toAssets>;

export class AssetsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    assetTag?: string;
    category?: string;
    location?: string;
  }): Promise<AssetsRow> {
    const result = await this.db.query<AssetsRow>(
      `INSERT INTO fac_assets
         (club_id, name, asset_tag, category, location)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.assetTag,
        input.category,
        input.location,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create assets record");
    }
    return row;
  }

  async findById(
    clubId: string,
    assetsId: string,
  ): Promise<AssetsRow | null> {
    const result = await this.db.query<AssetsRow>(
      `SELECT * FROM fac_assets
       WHERE club_id = $1 AND id = $2`,
      [clubId, assetsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AssetsListOptions,
  ): Promise<{ rows: AssetsRow[]; total: number }> {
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
      this.db.query<AssetsRow>(
        `SELECT r.* FROM fac_assets r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_assets r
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
    assetsId: string,
    fields: {
      name?: string;
      assetTag?: string;
      category?: string;
      location?: string;
      status?: string;
    },
  ): Promise<AssetsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, assetsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.assetTag !== undefined) {
      push("asset_tag", fields.assetTag);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.location !== undefined) {
      push("location", fields.location);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, assetsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AssetsRow>(
      `UPDATE fac_assets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
