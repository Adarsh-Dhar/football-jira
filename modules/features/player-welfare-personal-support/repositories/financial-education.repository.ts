import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FinancialEducationRow {
  id: string;
  club_id: string;
  title: string;
  session_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FinancialEducationListOptions {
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

export function toFinancialEducation(row: FinancialEducationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    sessionOn: row.session_on ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FinancialEducation = ReturnType<typeof toFinancialEducation>;

export class FinancialEducationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    sessionOn?: string;
  }): Promise<FinancialEducationRow> {
    const result = await this.db.query<FinancialEducationRow>(
      `INSERT INTO welf_financial_education
         (club_id, title, session_on)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.sessionOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create financial-education record");
    }
    return row;
  }

  async findById(
    clubId: string,
    financial_educationId: string,
  ): Promise<FinancialEducationRow | null> {
    const result = await this.db.query<FinancialEducationRow>(
      `SELECT * FROM welf_financial_education
       WHERE club_id = $1 AND id = $2`,
      [clubId, financial_educationId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FinancialEducationListOptions,
  ): Promise<{ rows: FinancialEducationRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FinancialEducationRow>(
        `SELECT r.* FROM welf_financial_education r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_financial_education r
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
    financial_educationId: string,
    fields: {
      title?: string;
      sessionOn?: string;
    },
  ): Promise<FinancialEducationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, financial_educationId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.sessionOn !== undefined) {
      push("session_on", fields.sessionOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, financial_educationId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FinancialEducationRow>(
      `UPDATE welf_financial_education
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
