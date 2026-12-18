import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ActionItemsRow {
  id: string;
  club_id: string;
  title: string;
  meeting_id: string | null;
  owner_id: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  assignee_name?: string | null;
}

export interface ActionItemsListOptions {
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

export function toActionItems(row: ActionItemsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    meetingId: row.meeting_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    assigneeName: row.assignee_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ActionItems = ReturnType<typeof toActionItems>;

export class ActionItemsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    meetingId?: string;
    ownerId?: string;
    dueOn?: string;
  }): Promise<ActionItemsRow> {
    const result = await this.db.query<ActionItemsRow>(
      `INSERT INTO comms_action_items
         (club_id, title, meeting_id, owner_id, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.meetingId,
        input.ownerId,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create action-items record");
    }
    return row;
  }

  async findById(
    clubId: string,
    action_itemsId: string,
  ): Promise<ActionItemsRow | null> {
    const result = await this.db.query<ActionItemsRow>(
      `SELECT r.*, s.full_name AS assignee_name
       FROM comms_action_items r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.owner_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, action_itemsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ActionItemsListOptions,
  ): Promise<{ rows: ActionItemsRow[]; total: number }> {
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
      this.db.query<ActionItemsRow>(
        `SELECT r.*, s.full_name AS assignee_name
         FROM comms_action_items r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.owner_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_action_items r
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
    action_itemsId: string,
    fields: {
      title?: string;
      meetingId?: string;
      ownerId?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<ActionItemsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, action_itemsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.meetingId !== undefined) {
      push("meeting_id", fields.meetingId);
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
      return this.findById(clubId, action_itemsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ActionItemsRow>(
      `UPDATE comms_action_items
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
