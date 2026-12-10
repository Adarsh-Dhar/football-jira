import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ProductionRequestsRow {
  id: string;
  club_id: string;
  title: string;
  request_type: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ProductionRequestsListOptions {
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

export function toProductionRequests(row: ProductionRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    requestType: row.request_type ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ProductionRequests = ReturnType<typeof toProductionRequests>;

export class ProductionRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    requestType?: string;
    dueOn?: string;
  }): Promise<ProductionRequestsRow> {
    const result = await this.db.query<ProductionRequestsRow>(
      `INSERT INTO mktg_production_requests
         (club_id, title, request_type, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.requestType,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create production-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    production_requestsId: string,
  ): Promise<ProductionRequestsRow | null> {
    const result = await this.db.query<ProductionRequestsRow>(
      `SELECT * FROM mktg_production_requests
       WHERE club_id = $1 AND id = $2`,
      [clubId, production_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ProductionRequestsListOptions,
  ): Promise<{ rows: ProductionRequestsRow[]; total: number }> {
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
      this.db.query<ProductionRequestsRow>(
        `SELECT r.* FROM mktg_production_requests r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_production_requests r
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
    production_requestsId: string,
    fields: {
      title?: string;
      requestType?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<ProductionRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, production_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.requestType !== undefined) {
      push("request_type", fields.requestType);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, production_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ProductionRequestsRow>(
      `UPDATE mktg_production_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
