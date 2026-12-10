import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface IntegrityReportsRow {
  id: string;
  club_id: string;
  title: string;
  integrity_type: string;
  summary: string | null;
  reported_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface IntegrityReportsListOptions {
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

export function toIntegrityReports(row: IntegrityReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    integrityType: row.integrity_type ?? undefined,
    summary: row.summary ?? undefined,
    reportedOn: row.reported_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type IntegrityReports = ReturnType<typeof toIntegrityReports>;

export class IntegrityReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    integrityType: string;
    summary?: string;
    reportedOn?: string;
  }): Promise<IntegrityReportsRow> {
    const result = await this.db.query<IntegrityReportsRow>(
      `INSERT INTO ethics_integrity_reports
         (club_id, title, integrity_type, summary, reported_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.integrityType,
        input.summary,
        input.reportedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create integrity-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    integrity_reportsId: string,
  ): Promise<IntegrityReportsRow | null> {
    const result = await this.db.query<IntegrityReportsRow>(
      `SELECT * FROM ethics_integrity_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, integrity_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: IntegrityReportsListOptions,
  ): Promise<{ rows: IntegrityReportsRow[]; total: number }> {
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
      this.db.query<IntegrityReportsRow>(
        `SELECT r.* FROM ethics_integrity_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_integrity_reports r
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
    integrity_reportsId: string,
    fields: {
      title?: string;
      integrityType?: string;
      summary?: string;
      reportedOn?: string;
      status?: string;
    },
  ): Promise<IntegrityReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, integrity_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.integrityType !== undefined) {
      push("integrity_type", fields.integrityType);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.reportedOn !== undefined) {
      push("reported_on", fields.reportedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, integrity_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<IntegrityReportsRow>(
      `UPDATE ethics_integrity_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
