import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MessageThreadsRow {
  id: string;
  club_id: string;
  title: string;
  department_id: string | null;
  created_by_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  department_name?: string | null;
}

export interface MessageThreadsListOptions {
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

export function toMessageThreads(row: MessageThreadsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    departmentId: row.department_id ?? undefined,
    createdById: row.created_by_id ?? undefined,
    departmentName: row.department_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MessageThreads = ReturnType<typeof toMessageThreads>;

export class MessageThreadsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    departmentId?: string;
    createdById?: string;
  }): Promise<MessageThreadsRow> {
    const result = await this.db.query<MessageThreadsRow>(
      `INSERT INTO comms_message_threads
         (club_id, title, department_id, created_by_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.departmentId,
        input.createdById,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create message-threads record");
    }
    return row;
  }

  async findById(
    clubId: string,
    message_threadsId: string,
  ): Promise<MessageThreadsRow | null> {
    const result = await this.db.query<MessageThreadsRow>(
      `SELECT r.*, d.name AS department_name
       FROM comms_message_threads r
       LEFT JOIN dept_departments d
             ON d.club_id = r.club_id AND d.id = r.department_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, message_threadsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MessageThreadsListOptions,
  ): Promise<{ rows: MessageThreadsRow[]; total: number }> {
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
      this.db.query<MessageThreadsRow>(
        `SELECT r.*, d.name AS department_name
         FROM comms_message_threads r
       LEFT JOIN dept_departments d
                      ON d.club_id = r.club_id AND d.id = r.department_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_message_threads r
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
    message_threadsId: string,
    fields: {
      title?: string;
      departmentId?: string;
      createdById?: string;
      status?: string;
    },
  ): Promise<MessageThreadsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, message_threadsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.createdById !== undefined) {
      push("created_by_id", fields.createdById);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, message_threadsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MessageThreadsRow>(
      `UPDATE comms_message_threads
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
