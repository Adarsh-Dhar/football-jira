import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ChecklistsRow {
  id: string;
  club_id: string;
  title: string;
  context: string | null;
  items: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ChecklistsListOptions {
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

export function toChecklists(row: ChecklistsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    context: row.context ?? undefined,
    items: row.items ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Checklists = ReturnType<typeof toChecklists>;

export class ChecklistsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    context?: string;
    items?: string;
  }): Promise<ChecklistsRow> {
    const result = await this.db.query<ChecklistsRow>(
      `INSERT INTO sop_checklists
         (club_id, title, context, items)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.context,
        input.items,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create checklists record");
    }
    return row;
  }

  async findById(
    clubId: string,
    checklistsId: string,
  ): Promise<ChecklistsRow | null> {
    const result = await this.db.query<ChecklistsRow>(
      `SELECT * FROM sop_checklists
       WHERE club_id = $1 AND id = $2`,
      [clubId, checklistsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ChecklistsListOptions,
  ): Promise<{ rows: ChecklistsRow[]; total: number }> {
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
      this.db.query<ChecklistsRow>(
        `SELECT r.* FROM sop_checklists r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sop_checklists r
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
    checklistsId: string,
    fields: {
      title?: string;
      context?: string;
      items?: string;
      status?: string;
    },
  ): Promise<ChecklistsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, checklistsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.context !== undefined) {
      push("context", fields.context);
    }
    if (fields.items !== undefined) {
      push("items", fields.items);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, checklistsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ChecklistsRow>(
      `UPDATE sop_checklists
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
