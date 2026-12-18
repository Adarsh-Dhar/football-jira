import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StockLevelsRow {
  id: string;
  club_id: string;
  item_id: string;
  location: string | null;
  quantity: number;
  created_at: string | Date;
  updated_at: string | Date;
  item_name?: string | null;
}

export interface StockLevelsListOptions {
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

export function toStockLevels(row: StockLevelsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    itemId: row.item_id ?? undefined,
    location: row.location ?? undefined,
    quantity: row.quantity == null ? undefined : Number(row.quantity),
    itemName: row.item_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type StockLevels = ReturnType<typeof toStockLevels>;

export class StockLevelsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    itemId: string;
    location?: string;
    quantity: number;
  }): Promise<StockLevelsRow> {
    const result = await this.db.query<StockLevelsRow>(
      `INSERT INTO kit_stock_levels
         (club_id, item_id, location, quantity)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.itemId,
        input.location,
        input.quantity,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create stock-levels record");
    }
    return row;
  }

  async findById(
    clubId: string,
    stock_levelsId: string,
  ): Promise<StockLevelsRow | null> {
    const result = await this.db.query<StockLevelsRow>(
      `SELECT r.*, i.name AS item_name
       FROM kit_stock_levels r
       LEFT JOIN kit_items i
             ON i.club_id = r.club_id AND i.id = r.item_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, stock_levelsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StockLevelsListOptions,
  ): Promise<{ rows: StockLevelsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<StockLevelsRow>(
        `SELECT r.*, i.name AS item_name
         FROM kit_stock_levels r
       LEFT JOIN kit_items i
                      ON i.club_id = r.club_id AND i.id = r.item_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_stock_levels r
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
    stock_levelsId: string,
    fields: {
      itemId?: string;
      location?: string;
      quantity?: number;
    },
  ): Promise<StockLevelsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, stock_levelsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.itemId !== undefined) {
      push("item_id", fields.itemId);
    }
    if (fields.location !== undefined) {
      push("location", fields.location);
    }
    if (fields.quantity !== undefined) {
      push("quantity", fields.quantity);
    }

    if (sets.length === 0) {
      return this.findById(clubId, stock_levelsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<StockLevelsRow>(
      `UPDATE kit_stock_levels
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
