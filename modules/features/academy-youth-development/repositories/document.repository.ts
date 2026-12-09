import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface DocumentRow {
  id: string;
  club_id: string;
  owner_type: string;
  owner_id: string;
  document_type: string;
  title: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: string | number;
  storage_key: string;
  classification: string;
  status: string;
  verified_by: string | null;
  verified_at: string | Date | null;
  expires_at: string | Date | null;
  uploaded_by: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DocumentVerificationRow {
  id: string;
  club_id: string;
  document_id: string;
  decision: string;
  notes: string | null;
  actor_id: string | null;
  created_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toDocument(row: DocumentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    documentType: row.document_type,
    title: row.title ?? undefined,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    classification: row.classification,
    status: row.status,
    verifiedBy: row.verified_by ?? undefined,
    verifiedAt: iso(row.verified_at) ?? undefined,
    expiresAt: isoDate(row.expires_at) ?? undefined,
    uploadedBy: row.uploaded_by,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Document = ReturnType<typeof toDocument>;

export function toDocumentVerification(
  row: DocumentVerificationRow,
) {
  return {
    id: row.id,
    documentId: row.document_id,
    decision: row.decision,
    notes: row.notes ?? undefined,
    actorId: row.actor_id ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export interface DocumentListOptions {
  playerId?: string;
  guardianId?: string;
  documentType?: string;
  verificationStatus?: string;
  page: number;
  limit: number;
}

export class DocumentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    ownerType: string;
    ownerId: string;
    documentType: string;
    title?: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
    classification?: string;
    expiresAt?: string;
    uploadedBy: string;
  }): Promise<DocumentRow> {
    const result = await this.db.query<DocumentRow>(
      `INSERT INTO documents
         (club_id, owner_type, owner_id, document_type,
          title, file_name, mime_type, size_bytes,
          storage_key, classification, expires_at,
          status, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
               $11::date, 'uploaded', $12)
       RETURNING *`,
      [
        input.clubId,
        input.ownerType,
        input.ownerId,
        input.documentType,
        input.title ?? null,
        input.fileName,
        input.mimeType,
        input.sizeBytes,
        input.storageKey,
        input.classification ?? "internal",
        input.expiresAt ?? null,
        input.uploadedBy,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create document");
    }
    return row;
  }

  async findById(
    clubId: string,
    documentId: string,
  ): Promise<DocumentRow | null> {
    const result = await this.db.query<DocumentRow>(
      `SELECT * FROM documents
       WHERE club_id = $1 AND id = $2`,
      [clubId, documentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DocumentListOptions,
  ): Promise<{ rows: DocumentRow[]; total: number }> {
    const conditions = ["d.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("d.owner_type = 'player' AND d.owner_id = ?", options.playerId);
    }
    if (options.guardianId) {
      add(
        "d.owner_type = 'guardian' AND d.owner_id = ?",
        options.guardianId,
      );
    }
    if (options.documentType) {
      add("d.document_type = ?", options.documentType);
    }
    if (options.verificationStatus) {
      add("d.status = ?", options.verificationStatus);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DocumentRow>(
        `SELECT d.* FROM documents d
         WHERE ${where}
         ORDER BY d.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM documents d
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async listForOwner(
    clubId: string,
    ownerType: string,
    ownerId: string,
  ): Promise<DocumentRow[]> {
    const result = await this.db.query<DocumentRow>(
      `SELECT * FROM documents
       WHERE club_id = $1 AND owner_type = $2 AND owner_id = $3
       ORDER BY created_at DESC`,
      [clubId, ownerType, ownerId],
    );
    return result.rows;
  }

  async update(
    clubId: string,
    documentId: string,
    fields: {
      status?: string;
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
      storageKey?: string;
      expiresAt?: string | null;
      verifiedBy?: string | null;
      verifiedAt?: string | null;
    },
  ): Promise<DocumentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, documentId];

    const columns: Record<string, string> = {
      status: "status",
      fileName: "file_name",
      mimeType: "mime_type",
      sizeBytes: "size_bytes",
      storageKey: "storage_key",
      expiresAt: "expires_at",
      verifiedBy: "verified_by",
      verifiedAt: "verified_at",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "expires_at"
            ? `${column} = $${params.length}::date`
            : column === "verified_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, documentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DocumentRow>(
      `UPDATE documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addVerification(input: {
    clubId: string;
    documentId: string;
    decision: string;
    notes?: string;
    actorId?: string;
  }): Promise<DocumentVerificationRow> {
    const result = await this.db.query<DocumentVerificationRow>(
      `INSERT INTO document_verifications
         (club_id, document_id, decision, notes, actor_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.documentId,
        input.decision,
        input.notes ?? null,
        input.actorId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record verification");
    }
    return row;
  }

  async listVerifications(
    clubId: string,
    documentId: string,
  ): Promise<DocumentVerificationRow[]> {
    const result = await this.db.query<DocumentVerificationRow>(
      `SELECT * FROM document_verifications
       WHERE club_id = $1 AND document_id = $2
       ORDER BY created_at DESC`,
      [clubId, documentId],
    );
    return result.rows;
  }

  async findExpiring(
    clubId: string,
    withinDays: number,
  ): Promise<DocumentRow[]> {
    const result = await this.db.query<DocumentRow>(
      `SELECT * FROM documents
       WHERE club_id = $1
         AND expires_at IS NOT NULL
         AND expires_at <= CURRENT_DATE + ($2 || ' days')::interval
         AND status NOT IN ('expired', 'deleted')
       ORDER BY expires_at`,
      [clubId, String(withinDays)],
    );
    return result.rows;
  }
}
