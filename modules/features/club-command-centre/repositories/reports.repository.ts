import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReportRow {
  id: string;
  club_id: string;
  title: string;
  report_type: string;
  period_start: string | Date | null;
  period_end: string | Date | null;
  parameters: Record<string, unknown> | string | null;
  status: string;
  result: Record<string, unknown> | string | null;
  generated_at: string | Date | null;
  error: string | null;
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

function day(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function jsonObject(
  value: Record<string, unknown> | string | null,
): Record<string, unknown> | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return undefined;
    }
  }
  return value;
}

export function toReport(row: ReportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    reportType: row.report_type,
    periodStart: day(row.period_start) ?? undefined,
    periodEnd: day(row.period_end) ?? undefined,
    parameters: jsonObject(row.parameters),
    status: row.status,
    result: jsonObject(row.result),
    generatedAt: iso(row.generated_at) ?? undefined,
    error: row.error ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Report = ReturnType<typeof toReport>;

export interface ReportListOptions {
  status?: string;
  reportType?: string;
  page: number;
  pageSize: number;
}

export class ReportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    reportType: string;
    periodStart?: string;
    periodEnd?: string;
    parameters?: Record<string, unknown>;
  }): Promise<ReportRow> {
    const result = await this.db.query<ReportRow>(
      `INSERT INTO cmd_reports
         (club_id, title, report_type, period_start, period_end,
          parameters)
       VALUES ($1, $2, $3, $4::date, $5::date, $6::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.reportType,
        input.periodStart ?? null,
        input.periodEnd ?? null,
        input.parameters ? JSON.stringify(input.parameters) : null,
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
      `SELECT * FROM cmd_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, reportId],
    );
    return result.rows[0] ?? null;
  }

  async findByIdAnyClub(
    reportId: string,
  ): Promise<ReportRow | null> {
    const result = await this.db.query<ReportRow>(
      `SELECT * FROM cmd_reports WHERE id = $1`,
      [reportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReportListOptions,
  ): Promise<{ rows: ReportRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.reportType) {
      add("report_type = ?", options.reportType);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReportRow>(
        `SELECT * FROM cmd_reports
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_reports
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async listRequested(
    limit: number,
  ): Promise<ReportRow[]> {
    const result = await this.db.query<ReportRow>(
      `SELECT * FROM cmd_reports
       WHERE status = 'requested'
       ORDER BY created_at
       LIMIT $1`,
      [limit],
    );
    return result.rows;
  }

  async update(
    clubId: string,
    reportId: string,
    fields: {
      title?: string;
      reportType?: string;
      periodStart?: string | null;
      periodEnd?: string | null;
      parameters?: Record<string, unknown> | null;
      status?: string;
      result?: Record<string, unknown> | null;
      generatedAt?: string | null;
      error?: string | null;
    },
  ): Promise<ReportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reportId];

    const columns: Record<string, string> = {
      title: "title",
      reportType: "report_type",
      periodStart: "period_start",
      periodEnd: "period_end",
      parameters: "parameters",
      status: "status",
      result: "result",
      generatedAt: "generated_at",
      error: "error",
    };

    const jsonColumns = new Set([
      "parameters",
      "result",
    ]);
    const dayColumns = new Set([
      "period_start",
      "period_end",
    ]);
    const tsColumns = new Set(["generated_at"]);

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(
          jsonColumns.has(column) && value !== null
            ? JSON.stringify(value)
            : value,
        );
        sets.push(
          jsonColumns.has(column)
            ? `${column} = $${params.length}::jsonb`
            : dayColumns.has(column)
              ? `${column} = $${params.length}::date`
              : tsColumns.has(column)
                ? `${column} = $${params.length}::timestamptz`
                : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, reportId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ReportRow>(
      `UPDATE cmd_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
