import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CorrespondenceRow {
  id: string;
  club_id: string;
  subject: string;
  direction: string | null;
  sent_on: string | null;
  content_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CorrespondenceListOptions {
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

export function toCorrespondence(row: CorrespondenceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    subject: row.subject ?? undefined,
    direction: row.direction ?? undefined,
    sentOn: row.sent_on ?? undefined,
    contentRef: row.content_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Correspondence = ReturnType<typeof toCorrespondence>;

export class CorrespondenceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    subject: string;
    direction?: string;
    sentOn?: string;
    contentRef?: string;
  }): Promise<CorrespondenceRow> {
    const result = await this.db.query<CorrespondenceRow>(
      `INSERT INTO comp_correspondence
         (club_id, subject, direction, sent_on, content_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.subject,
        input.direction,
        input.sentOn,
        input.contentRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create correspondence record");
    }
    return row;
  }

  async findById(
    clubId: string,
    correspondenceId: string,
  ): Promise<CorrespondenceRow | null> {
    const result = await this.db.query<CorrespondenceRow>(
      `SELECT * FROM comp_correspondence
       WHERE club_id = $1 AND id = $2`,
      [clubId, correspondenceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CorrespondenceListOptions,
  ): Promise<{ rows: CorrespondenceRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CorrespondenceRow>(
        `SELECT r.* FROM comp_correspondence r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_correspondence r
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
    correspondenceId: string,
    fields: {
      subject?: string;
      direction?: string;
      sentOn?: string;
      contentRef?: string;
    },
  ): Promise<CorrespondenceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, correspondenceId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.subject !== undefined) {
      push("subject", fields.subject);
    }
    if (fields.direction !== undefined) {
      push("direction", fields.direction);
    }
    if (fields.sentOn !== undefined) {
      push("sent_on", fields.sentOn);
    }
    if (fields.contentRef !== undefined) {
      push("content_ref", fields.contentRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, correspondenceId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CorrespondenceRow>(
      `UPDATE comp_correspondence
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
