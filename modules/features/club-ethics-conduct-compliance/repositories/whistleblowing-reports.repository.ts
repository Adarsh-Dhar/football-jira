import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface WhistleblowingReportsRow {
  id: string;
  club_id: string;
  category: string;
  summary: string | null;
  received_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WhistleblowingReportsListOptions {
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

export function toWhistleblowingReports(row: WhistleblowingReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    category: row.category ?? undefined,
    summary: row.summary ?? undefined,
    receivedAt: iso(row.received_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WhistleblowingReports = ReturnType<typeof toWhistleblowingReports>;

export class WhistleblowingReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    category: string;
    summary?: string;
    receivedAt?: string;
  }): Promise<WhistleblowingReportsRow> {
    const result = await this.db.query<WhistleblowingReportsRow>(
      `INSERT INTO ethics_whistleblowing_reports
         (club_id, category, summary, received_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.category,
        input.summary,
        input.receivedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create whistleblowing-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    whistleblowing_reportsId: string,
  ): Promise<WhistleblowingReportsRow | null> {
    const result = await this.db.query<WhistleblowingReportsRow>(
      `SELECT * FROM ethics_whistleblowing_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, whistleblowing_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WhistleblowingReportsListOptions,
  ): Promise<{ rows: WhistleblowingReportsRow[]; total: number }> {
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
      this.db.query<WhistleblowingReportsRow>(
        `SELECT r.* FROM ethics_whistleblowing_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_whistleblowing_reports r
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
    whistleblowing_reportsId: string,
    fields: {
      category?: string;
      summary?: string;
      receivedAt?: string;
      status?: string;
    },
  ): Promise<WhistleblowingReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, whistleblowing_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.receivedAt !== undefined) {
      push("received_at", fields.receivedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, whistleblowing_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<WhistleblowingReportsRow>(
      `UPDATE ethics_whistleblowing_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
