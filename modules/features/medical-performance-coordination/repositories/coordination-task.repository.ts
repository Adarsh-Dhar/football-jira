import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CoordinationTaskRow {
  id: string;
  club_id: string;
  title: string;
  department_id: string | null;
  due_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CoordinationTaskListOptions {
  status?: string;
  departmentId?: string;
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

export function toCoordinationTask(row: CoordinationTaskRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    departmentId: row.department_id ?? undefined,
    dueOn:
      row.due_on instanceof Date
        ? row.due_on.toISOString().slice(0, 10)
        : row.due_on
          ? String(row.due_on).slice(0, 10)
          : undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CoordinationTask = ReturnType<typeof toCoordinationTask>;

export class CoordinationTaskRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    departmentId?: string;
    dueOn?: string;
  }): Promise<CoordinationTaskRow> {
    const result = await this.db.query<CoordinationTaskRow>(
      `INSERT INTO medp_coordination_tasks
         (club_id, title, department_id, due_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.departmentId ?? null,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create coordination task");
    }
    return row;
  }

  async findById(
    clubId: string,
    taskId: string,
  ): Promise<CoordinationTaskRow | null> {
    const result = await this.db.query<CoordinationTaskRow>(
      `SELECT * FROM medp_coordination_tasks
       WHERE club_id = $1 AND id = $2`,
      [clubId, taskId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CoordinationTaskListOptions,
  ): Promise<{ rows: CoordinationTaskRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.departmentId) {
      add("department_id = ?", options.departmentId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CoordinationTaskRow>(
        `SELECT * FROM medp_coordination_tasks
         WHERE ${where}
         ORDER BY due_on NULLS LAST, created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_coordination_tasks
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
    taskId: string,
    fields: {
      title?: string;
      departmentId?: string | null;
      dueOn?: string | null;
      status?: string;
    },
  ): Promise<CoordinationTaskRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, taskId];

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
    if (fields.dueOn !== undefined) {
      params.push(fields.dueOn);
      sets.push(`due_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, taskId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CoordinationTaskRow>(
      `UPDATE medp_coordination_tasks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
