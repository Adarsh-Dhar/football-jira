import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface VisitorsRow {
  id: string;
  club_id: string;
  title: string;
  host_id: string | null;
  visit_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface VisitorsListOptions {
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

export function toVisitors(row: VisitorsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    hostId: row.host_id ?? undefined,
    visitAt: iso(row.visit_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Visitors = ReturnType<typeof toVisitors>;

export class VisitorsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    hostId?: string;
    visitAt?: string;
  }): Promise<VisitorsRow> {
    const result = await this.db.query<VisitorsRow>(
      `INSERT INTO sec_visitors
         (club_id, title, host_id, visit_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.hostId,
        input.visitAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create visitors record");
    }
    return row;
  }

  async findById(
    clubId: string,
    visitorsId: string,
  ): Promise<VisitorsRow | null> {
    const result = await this.db.query<VisitorsRow>(
      `SELECT * FROM sec_visitors
       WHERE club_id = $1 AND id = $2`,
      [clubId, visitorsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: VisitorsListOptions,
  ): Promise<{ rows: VisitorsRow[]; total: number }> {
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
      this.db.query<VisitorsRow>(
        `SELECT r.* FROM sec_visitors r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_visitors r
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
    visitorsId: string,
    fields: {
      title?: string;
      hostId?: string;
      visitAt?: string;
      status?: string;
    },
  ): Promise<VisitorsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, visitorsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.hostId !== undefined) {
      push("host_id", fields.hostId);
    }
    if (fields.visitAt !== undefined) {
      push("visit_at", fields.visitAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, visitorsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<VisitorsRow>(
      `UPDATE sec_visitors
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
