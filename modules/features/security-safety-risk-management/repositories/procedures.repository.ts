import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ProceduresRow {
  id: string;
  club_id: string;
  title: string;
  procedure_type: string | null;
  document_key: string | null;
  review_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ProceduresListOptions {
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

export function toProcedures(row: ProceduresRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    procedureType: row.procedure_type ?? undefined,
    documentKey: row.document_key ?? undefined,
    reviewOn: row.review_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Procedures = ReturnType<typeof toProcedures>;

export class ProceduresRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    procedureType?: string;
    documentKey?: string;
    reviewOn?: string;
  }): Promise<ProceduresRow> {
    const result = await this.db.query<ProceduresRow>(
      `INSERT INTO sec_procedures
         (club_id, title, procedure_type, document_key, review_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.procedureType,
        input.documentKey,
        input.reviewOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create procedures record");
    }
    return row;
  }

  async findById(
    clubId: string,
    proceduresId: string,
  ): Promise<ProceduresRow | null> {
    const result = await this.db.query<ProceduresRow>(
      `SELECT * FROM sec_procedures
       WHERE club_id = $1 AND id = $2`,
      [clubId, proceduresId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ProceduresListOptions,
  ): Promise<{ rows: ProceduresRow[]; total: number }> {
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
      this.db.query<ProceduresRow>(
        `SELECT r.* FROM sec_procedures r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_procedures r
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
    proceduresId: string,
    fields: {
      title?: string;
      procedureType?: string;
      documentKey?: string;
      reviewOn?: string;
      status?: string;
    },
  ): Promise<ProceduresRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, proceduresId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.procedureType !== undefined) {
      push("procedure_type", fields.procedureType);
    }
    if (fields.documentKey !== undefined) {
      push("document_key", fields.documentKey);
    }
    if (fields.reviewOn !== undefined) {
      push("review_on", fields.reviewOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, proceduresId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ProceduresRow>(
      `UPDATE sec_procedures
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
