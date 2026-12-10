import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchDocumentsRow {
  id: string;
  club_id: string;
  fixture_id: string | null;
  doc_type: string;
  file_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MatchDocumentsListOptions {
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

export function toMatchDocuments(row: MatchDocumentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    docType: row.doc_type ?? undefined,
    fileRef: row.file_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchDocuments = ReturnType<typeof toMatchDocuments>;

export class MatchDocumentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId?: string;
    docType: string;
    fileRef?: string;
  }): Promise<MatchDocumentsRow> {
    const result = await this.db.query<MatchDocumentsRow>(
      `INSERT INTO comp_match_documents
         (club_id, fixture_id, doc_type, file_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.docType,
        input.fileRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create match-documents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    match_documentsId: string,
  ): Promise<MatchDocumentsRow | null> {
    const result = await this.db.query<MatchDocumentsRow>(
      `SELECT * FROM comp_match_documents
       WHERE club_id = $1 AND id = $2`,
      [clubId, match_documentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchDocumentsListOptions,
  ): Promise<{ rows: MatchDocumentsRow[]; total: number }> {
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
      this.db.query<MatchDocumentsRow>(
        `SELECT r.* FROM comp_match_documents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_match_documents r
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
    match_documentsId: string,
    fields: {
      fixtureId?: string;
      docType?: string;
      fileRef?: string;
      status?: string;
    },
  ): Promise<MatchDocumentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, match_documentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.docType !== undefined) {
      push("doc_type", fields.docType);
    }
    if (fields.fileRef !== undefined) {
      push("file_ref", fields.fileRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, match_documentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MatchDocumentsRow>(
      `UPDATE comp_match_documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
