import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ApprovalsRow {
  id: string;
  club_id: string;
  title: string;
  target_id: string | null;
  approver_id: string | null;
  decided_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  approver_name?: string | null;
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
    targetId: row.target_id ?? undefined,
    approverId: row.approver_id ?? undefined,
    decidedAt: iso(row.decided_at) ?? undefined,
    approverName: row.approver_name ?? undefined,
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
    targetId?: string;
    approverId?: string;
    decidedAt?: string;
  }): Promise<ApprovalsRow> {
    const result = await this.db.query<ApprovalsRow>(
      `INSERT INTO recruit_approvals
         (club_id, title, target_id, approver_id, decided_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.targetId,
        input.approverId,
        input.decidedAt,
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
      `SELECT r.*, s.full_name AS approver_name
       FROM recruit_approvals r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.approver_id
       WHERE r.club_id = $1 AND r.id = $2`,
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
        `SELECT r.*, s.full_name AS approver_name
         FROM recruit_approvals r
         LEFT JOIN hr_staff s
               ON s.club_id = r.club_id AND s.id = r.approver_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_approvals r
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
      targetId?: string;
      approverId?: string;
      decidedAt?: string;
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
    if (fields.targetId !== undefined) {
      push("target_id", fields.targetId);
    }
    if (fields.approverId !== undefined) {
      push("approver_id", fields.approverId);
    }
    if (fields.decidedAt !== undefined) {
      push("decided_at", fields.decidedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, approvalsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ApprovalsRow>(
      `UPDATE recruit_approvals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
