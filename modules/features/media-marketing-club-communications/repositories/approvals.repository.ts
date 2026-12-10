import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ApprovalsRow {
  id: string;
  club_id: string;
  title: string;
  content_id: string | null;
  approver_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ApprovalsListOptions {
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

export function toApprovals(row: ApprovalsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    contentId: row.content_id ?? undefined,
    approverId: row.approver_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Approvals = ReturnType<typeof toApprovals>;

export class ApprovalsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    contentId?: string;
    approverId?: string;
  }): Promise<ApprovalsRow> {
    const result = await this.db.query<ApprovalsRow>(
      `INSERT INTO mktg_approvals
         (club_id, title, content_id, approver_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.contentId,
        input.approverId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create approvals record");
    }
    return row;
  }

  async findById(
    clubId: string,
    approvalsId: string,
  ): Promise<ApprovalsRow | null> {
    const result = await this.db.query<ApprovalsRow>(
      `SELECT * FROM mktg_approvals
       WHERE club_id = $1 AND id = $2`,
      [clubId, approvalsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ApprovalsListOptions,
  ): Promise<{ rows: ApprovalsRow[]; total: number }> {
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
      this.db.query<ApprovalsRow>(
        `SELECT r.* FROM mktg_approvals r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_approvals r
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
    approvalsId: string,
    fields: {
      title?: string;
      contentId?: string;
      approverId?: string;
      status?: string;
    },
  ): Promise<ApprovalsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, approvalsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.contentId !== undefined) {
      push("content_id", fields.contentId);
    }
    if (fields.approverId !== undefined) {
      push("approver_id", fields.approverId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, approvalsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ApprovalsRow>(
      `UPDATE mktg_approvals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
