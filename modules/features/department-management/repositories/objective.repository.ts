import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface ObjectiveRow {
  id: string;
  club_id: string;
  department_id: string;
  title: string;
  due_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  department_name?: string | null;
}


export interface ObjectiveListOptions {
  departmentId?: string;
  status?: string;
  overdue?: boolean;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toObjective(row: ObjectiveRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    departmentId: row.department_id,
    title: row.title,
    dueOn: isoDate(row.due_on) ?? undefined,
    departmentName: row.department_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Objective = ReturnType<typeof toObjective>;

export class ObjectiveRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    departmentId: string;
    title: string;
    dueOn?: string;
  }): Promise<ObjectiveRow> {
    const result = await this.db.query<ObjectiveRow>(
      `INSERT INTO dept_objectives
         (club_id, department_id, title, due_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
        input.clubId,
        input.departmentId,
        input.title,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create department objective");
    }
    return row;
  }

  async findById(
    clubId: string,
    objectiveId: string,
  ): Promise<ObjectiveRow | null> {
    const result = await this.db.query<ObjectiveRow>(
      `SELECT * FROM dept_objectives
       WHERE club_id = $1 AND id = $2`,
      [clubId, objectiveId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ObjectiveListOptions,
  ): Promise<{ rows: ObjectiveRow[]; total: number }> {
    const conditions = ["o.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.departmentId) {
      add("o.department_id = ?", options.departmentId);
    }
    if (options.status) {
      add("o.status = ?", options.status);
    }
    if (options.overdue) {
      conditions.push(
        `o.due_on IS NOT NULL AND o.due_on < CURRENT_DATE
         AND o.status IN ('open', 'in_progress')`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ObjectiveRow>(
        `SELECT o.*, d.name AS department_name
         FROM dept_objectives o
         LEFT JOIN dept_departments d
               ON d.club_id = o.club_id AND d.id = o.department_id
         WHERE ${where}
         ORDER BY o.due_on NULLS LAST, o.created_at DESC, o.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dept_objectives o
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
    objectiveId: string,
    fields: {
      departmentId?: string;
      title?: string;
      dueOn?: string | null;
      status?: string;
    },
  ): Promise<ObjectiveRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, objectiveId];

    const apply = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.departmentId !== undefined) {
      apply("department_id", fields.departmentId);
    }
    if (fields.title !== undefined) {
      apply("title", fields.title);
    }
    if (fields.dueOn !== undefined) {
      params.push(fields.dueOn);
      sets.push(`due_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      apply("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, objectiveId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ObjectiveRow>(
      `UPDATE dept_objectives
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
