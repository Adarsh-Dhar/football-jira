import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReportRow {
  id: string;
  club_id: string;
  title: string;
  fixture_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReportListOptions {
  fixtureId?: string;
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

export function toReport(row: ReportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    fixtureId: row.fixture_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Report = ReturnType<typeof toReport>;

export class ReportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    fixtureId?: string;
    status?: string;
  }): Promise<ReportRow> {
    const result = await this.db.query<ReportRow>(
      `INSERT INTO elig_reports
         (club_id, title, fixture_id, status)
       VALUES ($1, $2, $3, COALESCE($4, 'requested'))
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.fixtureId ?? null,
        input.status ?? null,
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
      `SELECT * FROM elig_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, reportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReportListOptions,
  ): Promise<{ rows: ReportRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fixtureId) {
      add("r.fixture_id = ?", options.fixtureId);
    }
    if (options.status) {
      add("r.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReportRow>(
        `SELECT r.* FROM elig_reports r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_reports r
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
      title?: string;
      fixtureId?: string | null;
      status?: string;
    },
  ): Promise<ReportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reportId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ReportRow>(
      `UPDATE elig_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Reports still waiting to be generated. */
  async listRequested(
    clubId: string,
    limit = 100,
  ): Promise<ReportRow[]> {
    const result = await this.db.query<ReportRow>(
      `SELECT * FROM elig_reports
       WHERE club_id = $1 AND status = 'requested'
       ORDER BY created_at
       LIMIT $2`,
      [clubId, limit],
    );
    return result.rows;
  }
}
