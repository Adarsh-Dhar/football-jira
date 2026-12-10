import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ItemsRow {
  id: string;
  club_id: string;
  name: string;
  category: string;
  sku: string | null;
  size: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ItemsListOptions {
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

export function toItems(row: ItemsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    category: row.category ?? undefined,
    sku: row.sku ?? undefined,
    size: row.size ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Items = ReturnType<typeof toItems>;

export class ItemsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    category: string;
    sku?: string;
    size?: string;
  }): Promise<ItemsRow> {
    const result = await this.db.query<ItemsRow>(
      `INSERT INTO kit_items
         (club_id, name, category, sku, size)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.category,
        input.sku,
        input.size,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create items record");
    }
    return row;
  }

  async findById(
    clubId: string,
    itemsId: string,
  ): Promise<ItemsRow | null> {
    const result = await this.db.query<ItemsRow>(
      `SELECT * FROM kit_items
       WHERE club_id = $1 AND id = $2`,
      [clubId, itemsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ItemsListOptions,
  ): Promise<{ rows: ItemsRow[]; total: number }> {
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
      this.db.query<ItemsRow>(
        `SELECT r.* FROM kit_items r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_items r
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
    itemsId: string,
    fields: {
      name?: string;
      category?: string;
      sku?: string;
      size?: string;
      status?: string;
    },
  ): Promise<ItemsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, itemsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.sku !== undefined) {
      push("sku", fields.sku);
    }
    if (fields.size !== undefined) {
      push("size", fields.size);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, itemsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ItemsRow>(
      `UPDATE kit_items
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
