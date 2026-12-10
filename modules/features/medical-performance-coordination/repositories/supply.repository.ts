import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SupplyRow {
  id: string;
  club_id: string;
  item: string;
  quantity: number | null;
  reorder_level: number | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SupplyListOptions {
  search?: string;
  lowStock?: boolean;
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

export function toSupply(row: SupplyRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    item: row.item,
    quantity: row.quantity ?? undefined,
    reorderLevel: row.reorder_level ?? undefined,
    lowStock:
      row.quantity !== null &&
      row.reorder_level !== null &&
      row.quantity <= row.reorder_level,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Supply = ReturnType<typeof toSupply>;

export class SupplyRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    item: string;
    quantity?: number;
    reorderLevel?: number;
  }): Promise<SupplyRow> {
    const result = await this.db.query<SupplyRow>(
      `INSERT INTO medp_supplies
         (club_id, item, quantity, reorder_level)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.item,
        input.quantity ?? null,
        input.reorderLevel ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create supply item");
    }
    return row;
  }

  async findById(
    clubId: string,
    supplyId: string,
  ): Promise<SupplyRow | null> {
    const result = await this.db.query<SupplyRow>(
      `SELECT * FROM medp_supplies
       WHERE club_id = $1 AND id = $2`,
      [clubId, supplyId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SupplyListOptions,
  ): Promise<{ rows: SupplyRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`item ILIKE $${params.length}`);
    }
    if (options.lowStock) {
      conditions.push(
        "quantity IS NOT NULL AND reorder_level IS NOT NULL AND quantity <= reorder_level",
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SupplyRow>(
        `SELECT * FROM medp_supplies
         WHERE ${where}
         ORDER BY item
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_supplies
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
    supplyId: string,
    fields: {
      item?: string;
      quantity?: number | null;
      reorderLevel?: number | null;
    },
  ): Promise<SupplyRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, supplyId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.item !== undefined) {
      push("item", fields.item);
    }
    if (fields.quantity !== undefined) {
      push("quantity", fields.quantity);
    }
    if (fields.reorderLevel !== undefined) {
      push("reorder_level", fields.reorderLevel);
    }

    if (sets.length === 0) {
      return this.findById(clubId, supplyId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SupplyRow>(
      `UPDATE medp_supplies
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
