import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReportsRow {
  id: string;
  club_id: string;
  title: string;
  period: string | null;
  storage_key: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReportsListOptions {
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

export function toReports(row: ReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    period: row.period ?? undefined,
    storageKey: row.storage_key ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Reports = ReturnType<typeof toReports>;

export class ReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    period?: string;
    storageKey?: string;
  }): Promise<ReportsRow> {
    const result = await this.db.query<ReportsRow>(
      `INSERT INTO recruit_reports
         (club_id, title, period, storage_key)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.period,
        input.storageKey,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    reportsId: string,
  ): Promise<ReportsRow | null> {
    const result = await this.db.query<ReportsRow>(
      `SELECT * FROM recruit_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReportsListOptions,
  ): Promise<{ rows: ReportsRow[]; total: number }> {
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
      this.db.query<ReportsRow>(
        `SELECT r.* FROM recruit_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_reports r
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
    reportsId: string,
    fields: {
      title?: string;
      period?: string;
      storageKey?: string;
      status?: string;
    },
  ): Promise<ReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.period !== undefined) {
      push("period", fields.period);
    }
    if (fields.storageKey !== undefined) {
      push("storage_key", fields.storageKey);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ReportsRow>(
      `UPDATE recruit_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
