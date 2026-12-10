import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CateringOrdersRow {
  id: string;
  club_id: string;
  supplier_id: string | null;
  event_ref: string | null;
  order_date: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CateringOrdersListOptions {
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

export function toCateringOrders(row: CateringOrdersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    supplierId: row.supplier_id ?? undefined,
    eventRef: row.event_ref ?? undefined,
    orderDate: row.order_date ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CateringOrders = ReturnType<typeof toCateringOrders>;

export class CateringOrdersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    supplierId?: string;
    eventRef?: string;
    orderDate?: string;
  }): Promise<CateringOrdersRow> {
    const result = await this.db.query<CateringOrdersRow>(
      `INSERT INTO nutr_catering_orders
         (club_id, supplier_id, event_ref, order_date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.supplierId,
        input.eventRef,
        input.orderDate,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create catering-orders record");
    }
    return row;
  }

  async findById(
    clubId: string,
    catering_ordersId: string,
  ): Promise<CateringOrdersRow | null> {
    const result = await this.db.query<CateringOrdersRow>(
      `SELECT * FROM nutr_catering_orders
       WHERE club_id = $1 AND id = $2`,
      [clubId, catering_ordersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CateringOrdersListOptions,
  ): Promise<{ rows: CateringOrdersRow[]; total: number }> {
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
      this.db.query<CateringOrdersRow>(
        `SELECT r.* FROM nutr_catering_orders r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_catering_orders r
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
    catering_ordersId: string,
    fields: {
      supplierId?: string;
      eventRef?: string;
      orderDate?: string;
      status?: string;
    },
  ): Promise<CateringOrdersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, catering_ordersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.supplierId !== undefined) {
      push("supplier_id", fields.supplierId);
    }
    if (fields.eventRef !== undefined) {
      push("event_ref", fields.eventRef);
    }
    if (fields.orderDate !== undefined) {
      push("order_date", fields.orderDate);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, catering_ordersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CateringOrdersRow>(
      `UPDATE nutr_catering_orders
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
