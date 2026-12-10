import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SafeguardingCasesRow {
  id: string;
  club_id: string;
  case_ref: string;
  summary: string | null;
  reported_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SafeguardingCasesListOptions {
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

export function toSafeguardingCases(row: SafeguardingCasesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    caseRef: row.case_ref ?? undefined,
    summary: row.summary ?? undefined,
    reportedOn: row.reported_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SafeguardingCases = ReturnType<typeof toSafeguardingCases>;

export class SafeguardingCasesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    caseRef: string;
    summary?: string;
    reportedOn?: string;
  }): Promise<SafeguardingCasesRow> {
    const result = await this.db.query<SafeguardingCasesRow>(
      `INSERT INTO ethics_safeguarding_cases
         (club_id, case_ref, summary, reported_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.caseRef,
        input.summary,
        input.reportedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create safeguarding-cases record");
    }
    return row;
  }

  async findById(
    clubId: string,
    safeguarding_casesId: string,
  ): Promise<SafeguardingCasesRow | null> {
    const result = await this.db.query<SafeguardingCasesRow>(
      `SELECT * FROM ethics_safeguarding_cases
       WHERE club_id = $1 AND id = $2`,
      [clubId, safeguarding_casesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SafeguardingCasesListOptions,
  ): Promise<{ rows: SafeguardingCasesRow[]; total: number }> {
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
      this.db.query<SafeguardingCasesRow>(
        `SELECT r.* FROM ethics_safeguarding_cases r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_safeguarding_cases r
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
    safeguarding_casesId: string,
    fields: {
      caseRef?: string;
      summary?: string;
      reportedOn?: string;
      status?: string;
    },
  ): Promise<SafeguardingCasesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, safeguarding_casesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.caseRef !== undefined) {
      push("case_ref", fields.caseRef);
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
      return this.findById(clubId, safeguarding_casesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SafeguardingCasesRow>(
      `UPDATE ethics_safeguarding_cases
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
