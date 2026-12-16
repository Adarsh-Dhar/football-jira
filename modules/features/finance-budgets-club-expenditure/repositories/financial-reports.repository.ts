import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FinancialReportsRow {
  id: string;
  club_id: string;
  title: string;
  period_start: string | null;
  period_end: string | null;
  parameters: unknown;
  report_data: unknown;
  generated_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FinancialReportsListOptions {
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

export function toFinancialReports(row: FinancialReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    periodStart: row.period_start ?? undefined,
    periodEnd: row.period_end ?? undefined,
    parameters: row.parameters ?? undefined,
    reportData: row.report_data ?? undefined,
    generatedAt: iso(row.generated_at),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FinancialReports = ReturnType<typeof toFinancialReports>;

export class FinancialReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    periodStart?: string;
    periodEnd?: string;
    parameters?: string;
  }): Promise<FinancialReportsRow> {
    const result = await this.db.query<FinancialReportsRow>(
      `INSERT INTO fin_financial_reports
         (club_id, title, period_start, period_end, parameters)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.periodStart,
        input.periodEnd,
        input.parameters,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create financial-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    financial_reportsId: string,
  ): Promise<FinancialReportsRow | null> {
    const result = await this.db.query<FinancialReportsRow>(
      `SELECT * FROM fin_financial_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, financial_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FinancialReportsListOptions,
  ): Promise<{ rows: FinancialReportsRow[]; total: number }> {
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
      this.db.query<FinancialReportsRow>(
        `SELECT r.* FROM fin_financial_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_financial_reports r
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
    financial_reportsId: string,
    fields: {
      title?: string;
      periodStart?: string;
      periodEnd?: string;
      parameters?: string;
      reportData?: unknown;
      generatedAt?: string | null;
      status?: string;
    },
  ): Promise<FinancialReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, financial_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.periodStart !== undefined) {
      push("period_start", fields.periodStart);
    }
    if (fields.periodEnd !== undefined) {
      push("period_end", fields.periodEnd);
    }
    if (fields.parameters !== undefined) {
      push("parameters", fields.parameters);
    }
    if (fields.reportData !== undefined) {
      push("report_data", fields.reportData === null ? null : JSON.stringify(fields.reportData));
    }
    if (fields.generatedAt !== undefined) {
      push("generated_at", fields.generatedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, financial_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FinancialReportsRow>(
      `UPDATE fin_financial_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
