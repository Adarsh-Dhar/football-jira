import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface DepartmentRow {
  id: string;
  club_id: string;
  name: string;
  code: string;
  head_id: string | null;
  parent_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  head_name?: string | null;
  parent_name?: string | null;
}

export interface DepartmentListOptions {
  status?: string;
  parentId?: string;
  search?: string;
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

export function toDepartment(row: DepartmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    code: row.code,
    headId: row.head_id ?? undefined,
    parentId: row.parent_id ?? undefined,
    headName: row.head_name ?? undefined,
    parentName: row.parent_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Department = ReturnType<typeof toDepartment>;

export class DepartmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    code: string;
    headId?: string;
    parentId?: string;
  }): Promise<DepartmentRow> {
    const result = await this.db.query<DepartmentRow>(
      `INSERT INTO dept_departments
         (club_id, name, code, head_id, parent_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.code,
        input.headId ?? null,
        input.parentId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create department");
    }
    return row;
  }

  async findById(
    clubId: string,
    departmentId: string,
  ): Promise<DepartmentRow | null> {
    const result = await this.db.query<DepartmentRow>(
      `SELECT * FROM dept_departments
       WHERE club_id = $1 AND id = $2`,
      [clubId, departmentId],
    );
    return result.rows[0] ?? null;
  }

  async findByCode(
    clubId: string,
    code: string,
  ): Promise<DepartmentRow | null> {
    const result = await this.db.query<DepartmentRow>(
      `SELECT * FROM dept_departments
       WHERE club_id = $1 AND code = $2`,
      [clubId, code],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DepartmentListOptions,
  ): Promise<{ rows: DepartmentRow[]; total: number }> {
    const conditions = ["d.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("d.status = ?", options.status);
    }
    if (options.parentId) {
      add("d.parent_id = ?", options.parentId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(d.name ILIKE $${params.length} OR d.code ILIKE $${params.length})`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DepartmentRow>(
        `SELECT d.*, h.full_name AS head_name, pd.name AS parent_name
         FROM dept_departments d
         LEFT JOIN hr_staff h
               ON h.club_id = d.club_id AND h.id = d.head_id
         LEFT JOIN dept_departments pd
               ON pd.club_id = d.club_id AND pd.id = d.parent_id
         WHERE ${where}
         ORDER BY d.name, d.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dept_departments d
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
    departmentId: string,
    fields: {
      name?: string;
      code?: string;
      headId?: string | null;
      parentId?: string | null;
      status?: string;
    },
  ): Promise<DepartmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, departmentId];

    const columns: Record<string, string> = {
      name: "name",
      code: "code",
      headId: "head_id",
      parentId: "parent_id",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, departmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DepartmentRow>(
      `UPDATE dept_departments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async countActiveChildren(
    clubId: string,
    departmentId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM dept_departments
       WHERE club_id = $1 AND parent_id = $2 AND status = 'active'`,
      [clubId, departmentId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }

  /** Detect a parent chain cycle for departmentId -> parentId. */
  async wouldCreateCycle(
    clubId: string,
    departmentId: string,
    parentId: string,
  ): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `WITH RECURSIVE ancestors AS (
         SELECT id, parent_id FROM dept_departments
         WHERE club_id = $1 AND id = $2
         UNION ALL
         SELECT d.id, d.parent_id FROM dept_departments d
         JOIN ancestors a ON d.id = a.parent_id
         WHERE d.club_id = $1
       )
       SELECT id FROM ancestors WHERE id = $3 LIMIT 1`,
      [clubId, parentId, departmentId],
    );
    return result.rows.length > 0;
  }
}
