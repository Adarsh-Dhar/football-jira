import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DocumentsRow {
  id: string;
  club_id: string;
  staff_id: string;
  doc_type: string;
  file_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DocumentsListOptions {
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

export function toDocuments(row: DocumentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    docType: row.doc_type ?? undefined,
    fileRef: row.file_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Documents = ReturnType<typeof toDocuments>;

export class DocumentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    docType: string;
    fileRef?: string;
  }): Promise<DocumentsRow> {
    const result = await this.db.query<DocumentsRow>(
      `INSERT INTO hr_documents
         (club_id, staff_id, doc_type, file_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.docType,
        input.fileRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create documents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    documentsId: string,
  ): Promise<DocumentsRow | null> {
    const result = await this.db.query<DocumentsRow>(
      `SELECT * FROM hr_documents
       WHERE club_id = $1 AND id = $2`,
      [clubId, documentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DocumentsListOptions,
  ): Promise<{ rows: DocumentsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DocumentsRow>(
        `SELECT r.* FROM hr_documents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_documents r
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
    documentsId: string,
    fields: {
      staffId?: string;
      docType?: string;
      fileRef?: string;
    },
  ): Promise<DocumentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, documentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.docType !== undefined) {
      push("doc_type", fields.docType);
    }
    if (fields.fileRef !== undefined) {
      push("file_ref", fields.fileRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, documentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DocumentsRow>(
      `UPDATE hr_documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
