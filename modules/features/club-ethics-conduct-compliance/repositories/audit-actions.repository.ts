import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AuditActionsRow {
  id: string;
  club_id: string;
  audit_id: string;
  title: string;
  owner_id: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AuditActionsListOptions {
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

export function toAuditActions(row: AuditActionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    auditId: row.audit_id ?? undefined,
    title: row.title ?? undefined,
    ownerId: row.owner_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AuditActions = ReturnType<typeof toAuditActions>;

export class AuditActionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    auditId: string;
    title: string;
    ownerId?: string;
    dueOn?: string;
  }): Promise<AuditActionsRow> {
    const result = await this.db.query<AuditActionsRow>(
      `INSERT INTO ethics_audit_actions
         (club_id, audit_id, title, owner_id, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.auditId,
        input.title,
        input.ownerId,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create audit-actions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    audit_actionsId: string,
  ): Promise<AuditActionsRow | null> {
    const result = await this.db.query<AuditActionsRow>(
      `SELECT * FROM ethics_audit_actions
       WHERE club_id = $1 AND id = $2`,
      [clubId, audit_actionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AuditActionsListOptions,
  ): Promise<{ rows: AuditActionsRow[]; total: number }> {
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
      this.db.query<AuditActionsRow>(
        `SELECT r.* FROM ethics_audit_actions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_audit_actions r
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
    audit_actionsId: string,
    fields: {
      auditId?: string;
      title?: string;
      ownerId?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<AuditActionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, audit_actionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.auditId !== undefined) {
      push("audit_id", fields.auditId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, audit_actionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AuditActionsRow>(
      `UPDATE ethics_audit_actions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
