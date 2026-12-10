import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DocumentVersionsRow {
  id: string;
  club_id: string;
  document_id: string;
  version_label: string;
  content_ref: string | null;
  change_note: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DocumentVersionsListOptions {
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

export function toDocumentVersions(row: DocumentVersionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    documentId: row.document_id ?? undefined,
    versionLabel: row.version_label ?? undefined,
    contentRef: row.content_ref ?? undefined,
    changeNote: row.change_note ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DocumentVersions = ReturnType<typeof toDocumentVersions>;

export class DocumentVersionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    documentId: string;
    versionLabel: string;
    contentRef?: string;
    changeNote?: string;
  }): Promise<DocumentVersionsRow> {
    const result = await this.db.query<DocumentVersionsRow>(
      `INSERT INTO sop_document_versions
         (club_id, document_id, version_label, content_ref, change_note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.documentId,
        input.versionLabel,
        input.contentRef,
        input.changeNote,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create document-versions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    document_versionsId: string,
  ): Promise<DocumentVersionsRow | null> {
    const result = await this.db.query<DocumentVersionsRow>(
      `SELECT * FROM sop_document_versions
       WHERE club_id = $1 AND id = $2`,
      [clubId, document_versionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DocumentVersionsListOptions,
  ): Promise<{ rows: DocumentVersionsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DocumentVersionsRow>(
        `SELECT r.* FROM sop_document_versions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sop_document_versions r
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
    document_versionsId: string,
    fields: {
      documentId?: string;
      versionLabel?: string;
      contentRef?: string;
      changeNote?: string;
    },
  ): Promise<DocumentVersionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, document_versionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.documentId !== undefined) {
      push("document_id", fields.documentId);
    }
    if (fields.versionLabel !== undefined) {
      push("version_label", fields.versionLabel);
    }
    if (fields.contentRef !== undefined) {
      push("content_ref", fields.contentRef);
    }
    if (fields.changeNote !== undefined) {
      push("change_note", fields.changeNote);
    }

    if (sets.length === 0) {
      return this.findById(clubId, document_versionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DocumentVersionsRow>(
      `UPDATE sop_document_versions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
