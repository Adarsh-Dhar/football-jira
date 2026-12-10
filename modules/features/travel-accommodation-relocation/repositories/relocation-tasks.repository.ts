import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RelocationTasksRow {
  id: string;
  club_id: string;
  case_id: string;
  title: string;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RelocationTasksListOptions {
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

export function toRelocationTasks(row: RelocationTasksRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    caseId: row.case_id ?? undefined,
    title: row.title ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RelocationTasks = ReturnType<typeof toRelocationTasks>;

export class RelocationTasksRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    caseId: string;
    title: string;
    dueOn?: string;
  }): Promise<RelocationTasksRow> {
    const result = await this.db.query<RelocationTasksRow>(
      `INSERT INTO accom_relocation_tasks
         (club_id, case_id, title, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.caseId,
        input.title,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create relocation-tasks record");
    }
    return row;
  }

  async findById(
    clubId: string,
    relocation_tasksId: string,
  ): Promise<RelocationTasksRow | null> {
    const result = await this.db.query<RelocationTasksRow>(
      `SELECT * FROM accom_relocation_tasks
       WHERE club_id = $1 AND id = $2`,
      [clubId, relocation_tasksId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RelocationTasksListOptions,
  ): Promise<{ rows: RelocationTasksRow[]; total: number }> {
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
      this.db.query<RelocationTasksRow>(
        `SELECT r.* FROM accom_relocation_tasks r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_relocation_tasks r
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
    relocation_tasksId: string,
    fields: {
      caseId?: string;
      title?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<RelocationTasksRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, relocation_tasksId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.caseId !== undefined) {
      push("case_id", fields.caseId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, relocation_tasksId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RelocationTasksRow>(
      `UPDATE accom_relocation_tasks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
