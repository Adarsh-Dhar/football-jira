import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StockItemsRow {
  id: string;
  club_id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface StockItemsListOptions {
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

export function toStockItems(row: StockItemsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    quantity: row.quantity == null ? undefined : Number(row.quantity),
    unit: row.unit ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type StockItems = ReturnType<typeof toStockItems>;

export class StockItemsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    quantity?: number;
    unit?: string;
  }): Promise<StockItemsRow> {
    const result = await this.db.query<StockItemsRow>(
      `INSERT INTO nutr_stock_items
         (club_id, name, quantity, unit)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.quantity,
        input.unit,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create stock-items record");
    }
    return row;
  }

  async findById(
    clubId: string,
    stock_itemsId: string,
  ): Promise<StockItemsRow | null> {
    const result = await this.db.query<StockItemsRow>(
      `SELECT * FROM nutr_stock_items
       WHERE club_id = $1 AND id = $2`,
      [clubId, stock_itemsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StockItemsListOptions,
  ): Promise<{ rows: StockItemsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<StockItemsRow>(
        `SELECT r.* FROM nutr_stock_items r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_stock_items r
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
    stock_itemsId: string,
    fields: {
      name?: string;
      quantity?: number;
      unit?: string;
    },
  ): Promise<StockItemsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, stock_itemsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.quantity !== undefined) {
      push("quantity", fields.quantity);
    }
    if (fields.unit !== undefined) {
      push("unit", fields.unit);
    }

    if (sets.length === 0) {
      return this.findById(clubId, stock_itemsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<StockItemsRow>(
      `UPDATE nutr_stock_items
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
