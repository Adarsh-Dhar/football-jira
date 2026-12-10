import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReportRow {
  id: string;
  club_id: string;
  title: string;
  period_start: string | Date | null;
  period_end: string | Date | null;
  parameters: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toReport(row: ReportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    periodStart: isoDate(row.period_start),
    periodEnd: isoDate(row.period_end),
    parameters: row.parameters,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Report = ReturnType<typeof toReport>;

export interface ReportListOptions {
    status?: string;
    page: number;
    limit: number;
}

export class ReportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    periodStart?: string | Date | null;
    periodEnd?: string | Date | null;
    parameters?: unknown;
  }): Promise<ReportRow> {
    const result = await this.db.query<ReportRow>(
      `INSERT INTO injury_reports
         (club_id, title, period_start, period_end, parameters)
       VALUES ($1, $2, $3::date, $4::date, $5::jsonb)
       RETURNING *`,
      [
input.clubId,
      input.title,
      input.periodStart,
      input.periodEnd,
      input.parameters === undefined ? null : JSON.stringify(input.parameters)
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create report");
    }
    return row;
  }

  async findById(
    clubId: string,
    reportId: string,
  ): Promise<ReportRow | null> {
    const result = await this.db.query<ReportRow>(
      `SELECT * FROM injury_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, reportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReportListOptions,
  ): Promise<{ rows: ReportRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReportRow>(
        `SELECT x.* FROM injury_reports x
         WHERE ${where}
         ORDER BY x.created_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_reports x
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
    reportId: string,
    fields: {
    title?: string | null;
    periodStart?: string | Date | null;
    periodEnd?: string | Date | null;
    parameters?: unknown;
    status?: string | null;
    },
  ): Promise<ReportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reportId];

    if (fields.title !== undefined) {
      params.push(fields.title);
      sets.push(`title = $${params.length}`);
    }
    if (fields.periodStart !== undefined) {
      params.push(fields.periodStart);
      sets.push(`period_start = $${params.length}::date`);
    }
    if (fields.periodEnd !== undefined) {
      params.push(fields.periodEnd);
      sets.push(`period_end = $${params.length}::date`);
    }
    if (fields.parameters !== undefined) {
      params.push(fields.parameters === undefined ? null : JSON.stringify(fields.parameters));
      sets.push(`parameters = $${params.length}::jsonb`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reportId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ReportRow>(
      `UPDATE injury_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
