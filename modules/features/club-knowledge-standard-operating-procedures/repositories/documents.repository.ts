import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DocumentsRow {
  id: string;
  club_id: string;
  title: string;
  doc_type: string;
  owner_id: string | null;
  summary: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DocumentsListOptions {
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

export function toDocuments(row: DocumentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    docType: row.doc_type ?? undefined,
    ownerId: row.owner_id ?? undefined,
    summary: row.summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Documents = ReturnType<typeof toDocuments>;

export class DocumentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    docType: string;
    ownerId?: string;
    summary?: string;
  }): Promise<DocumentsRow> {
    const result = await this.db.query<DocumentsRow>(
      `INSERT INTO sop_documents
         (club_id, title, doc_type, owner_id, summary)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.docType,
        input.ownerId,
        input.summary,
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
      `SELECT * FROM sop_documents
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
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DocumentsRow>(
        `SELECT r.* FROM sop_documents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sop_documents r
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
      title?: string;
      docType?: string;
      ownerId?: string;
      summary?: string;
      status?: string;
    },
  ): Promise<DocumentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, documentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.docType !== undefined) {
      push("doc_type", fields.docType);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, documentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DocumentsRow>(
      `UPDATE sop_documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
