import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ChecklistItemsRow {
  id: string;
  club_id: string;
  title: string;
  plan_id: string | null;
  department_id: string | null;
  owner_id: string | null;
  due_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  owner_name?: string | null;
}

export interface ChecklistItemsListOptions {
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

export function toChecklistItems(row: ChecklistItemsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    planId: row.plan_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    dueAt: iso(row.due_at) ?? undefined,
    ownerName: row.owner_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ChecklistItems = ReturnType<typeof toChecklistItems>;

export class ChecklistItemsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    planId?: string;
    departmentId?: string;
    ownerId?: string;
    dueAt?: string;
  }): Promise<ChecklistItemsRow> {
    const result = await this.db.query<ChecklistItemsRow>(
      `INSERT INTO mday_checklist_items
         (club_id, title, plan_id, department_id, owner_id, due_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.planId,
        input.departmentId,
        input.ownerId,
        input.dueAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create checklist-items record");
    }
    return row;
  }

  async findById(
    clubId: string,
    checklist_itemsId: string,
  ): Promise<ChecklistItemsRow | null> {
    const result = await this.db.query<ChecklistItemsRow>(
      `SELECT r.*, s.full_name AS owner_name
       FROM mday_checklist_items r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.owner_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, checklist_itemsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ChecklistItemsListOptions,
  ): Promise<{ rows: ChecklistItemsRow[]; total: number }> {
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
      this.db.query<ChecklistItemsRow>(
        `SELECT r.*, s.full_name AS owner_name
         FROM mday_checklist_items r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.owner_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mday_checklist_items r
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
    checklist_itemsId: string,
    fields: {
      title?: string;
      planId?: string;
      departmentId?: string;
      ownerId?: string;
      dueAt?: string;
      status?: string;
    },
  ): Promise<ChecklistItemsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, checklist_itemsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.planId !== undefined) {
      push("plan_id", fields.planId);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.dueAt !== undefined) {
      push("due_at", fields.dueAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, checklist_itemsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ChecklistItemsRow>(
      `UPDATE mday_checklist_items
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
