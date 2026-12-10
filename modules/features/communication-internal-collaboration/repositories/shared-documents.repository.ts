import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SharedDocumentsRow {
  id: string;
  club_id: string;
  title: string;
  storage_key: string | null;
  audience: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SharedDocumentsListOptions {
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

export function toSharedDocuments(row: SharedDocumentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    storageKey: row.storage_key ?? undefined,
    audience: row.audience ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SharedDocuments = ReturnType<typeof toSharedDocuments>;

export class SharedDocumentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    storageKey?: string;
    audience?: string;
  }): Promise<SharedDocumentsRow> {
    const result = await this.db.query<SharedDocumentsRow>(
      `INSERT INTO comms_shared_documents
         (club_id, title, storage_key, audience)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.storageKey,
        input.audience,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create shared-documents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    shared_documentsId: string,
  ): Promise<SharedDocumentsRow | null> {
    const result = await this.db.query<SharedDocumentsRow>(
      `SELECT * FROM comms_shared_documents
       WHERE club_id = $1 AND id = $2`,
      [clubId, shared_documentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SharedDocumentsListOptions,
  ): Promise<{ rows: SharedDocumentsRow[]; total: number }> {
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
      this.db.query<SharedDocumentsRow>(
        `SELECT r.* FROM comms_shared_documents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_shared_documents r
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
    shared_documentsId: string,
    fields: {
      title?: string;
      storageKey?: string;
      audience?: string;
      status?: string;
    },
  ): Promise<SharedDocumentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, shared_documentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.storageKey !== undefined) {
      push("storage_key", fields.storageKey);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, shared_documentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SharedDocumentsRow>(
      `UPDATE comms_shared_documents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
