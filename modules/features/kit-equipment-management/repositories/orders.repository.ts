import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface OrdersRow {
  id: string;
  club_id: string;
  supplier: string;
  description: string;
  ordered_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface OrdersListOptions {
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

export function toOrders(row: OrdersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    supplier: row.supplier ?? undefined,
    description: row.description ?? undefined,
    orderedOn: row.ordered_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Orders = ReturnType<typeof toOrders>;

export class OrdersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    supplier: string;
    description: string;
    orderedOn?: string;
  }): Promise<OrdersRow> {
    const result = await this.db.query<OrdersRow>(
      `INSERT INTO kit_orders
         (club_id, supplier, description, ordered_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.supplier,
        input.description,
        input.orderedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create orders record");
    }
    return row;
  }

  async findById(
    clubId: string,
    ordersId: string,
  ): Promise<OrdersRow | null> {
    const result = await this.db.query<OrdersRow>(
      `SELECT * FROM kit_orders
       WHERE club_id = $1 AND id = $2`,
      [clubId, ordersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OrdersListOptions,
  ): Promise<{ rows: OrdersRow[]; total: number }> {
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
      this.db.query<OrdersRow>(
        `SELECT r.* FROM kit_orders r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_orders r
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
    ordersId: string,
    fields: {
      supplier?: string;
      description?: string;
      orderedOn?: string;
      status?: string;
    },
  ): Promise<OrdersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, ordersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.supplier !== undefined) {
      push("supplier", fields.supplier);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.orderedOn !== undefined) {
      push("ordered_on", fields.orderedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, ordersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<OrdersRow>(
      `UPDATE kit_orders
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
