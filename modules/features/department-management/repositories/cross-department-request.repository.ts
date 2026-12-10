import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface CrossDepartmentRequestRow {
  id: string;
  club_id: string;
  from_department_id: string;
  to_department_id: string;
  title: string;
  due_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CrossDepartmentRequestListOptions {
  fromDepartmentId?: string;
  toDepartmentId?: string;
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

export function toCrossDepartmentRequest(
  row: CrossDepartmentRequestRow,
) {
  return {
    id: row.id,
    clubId: row.club_id,
    fromDepartmentId: row.from_department_id,
    toDepartmentId: row.to_department_id,
    title: row.title,
    dueOn: isoDate(row.due_on) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CrossDepartmentRequest = ReturnType<
  typeof toCrossDepartmentRequest
>;

export class CrossDepartmentRequestRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fromDepartmentId: string;
    toDepartmentId: string;
    title: string;
    dueOn?: string;
  }): Promise<CrossDepartmentRequestRow> {
    const result = await this.db.query<CrossDepartmentRequestRow>(
      `INSERT INTO dept_cross_department_requests
         (club_id, from_department_id, to_department_id, title, due_on)
       VALUES ($1, $2, $3, $4, $5::date)
       RETURNING *`,
      [
        input.clubId,
        input.fromDepartmentId,
        input.toDepartmentId,
        input.title,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError(
        "Failed to create cross-department request",
      );
    }
    return row;
  }

  async findById(
    clubId: string,
    requestId: string,
  ): Promise<CrossDepartmentRequestRow | null> {
    const result = await this.db.query<CrossDepartmentRequestRow>(
      `SELECT * FROM dept_cross_department_requests
       WHERE club_id = $1 AND id = $2`,
      [clubId, requestId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CrossDepartmentRequestListOptions,
  ): Promise<{
    rows: CrossDepartmentRequestRow[];
    total: number;
  }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fromDepartmentId) {
      add("c.from_department_id = ?", options.fromDepartmentId);
    }
    if (options.toDepartmentId) {
      add("c.to_department_id = ?", options.toDepartmentId);
    }
    if (options.status) {
      add("c.status = ?", options.status);
    }
    if (options.overdue) {
      conditions.push(
        `c.due_on IS NOT NULL AND c.due_on < CURRENT_DATE
         AND c.status IN ('open', 'accepted')`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CrossDepartmentRequestRow>(
        `SELECT c.* FROM dept_cross_department_requests c
         WHERE ${where}
         ORDER BY c.due_on NULLS LAST, c.created_at DESC, c.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM dept_cross_department_requests c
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
    requestId: string,
    fields: {
      fromDepartmentId?: string;
      toDepartmentId?: string;
      title?: string;
      dueOn?: string | null;
      status?: string;
    },
  ): Promise<CrossDepartmentRequestRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, requestId];

    const apply = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fromDepartmentId !== undefined) {
      apply("from_department_id", fields.fromDepartmentId);
    }
    if (fields.toDepartmentId !== undefined) {
      apply("to_department_id", fields.toDepartmentId);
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
      return this.findById(clubId, requestId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CrossDepartmentRequestRow>(
      `UPDATE dept_cross_department_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
