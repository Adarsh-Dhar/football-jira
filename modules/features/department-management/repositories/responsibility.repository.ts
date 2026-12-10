import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface ResponsibilityRow {
  id: string;
  club_id: string;
  department_id: string;
  title: string;
  description: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ResponsibilityListOptions {
  departmentId?: string;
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

export function toResponsibility(row: ResponsibilityRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    departmentId: row.department_id,
    title: row.title,
    description: row.description ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Responsibility = ReturnType<typeof toResponsibility>;

export class ResponsibilityRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    departmentId: string;
    title: string;
    description?: string;
  }): Promise<ResponsibilityRow> {
    const result = await this.db.query<ResponsibilityRow>(
      `INSERT INTO dept_responsibilities
         (club_id, department_id, title, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.departmentId,
        input.title,
        input.description ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create department responsibility");
    }
    return row;
  }

  async findById(
    clubId: string,
    responsibilityId: string,
  ): Promise<ResponsibilityRow | null> {
    const result = await this.db.query<ResponsibilityRow>(
      `SELECT * FROM dept_responsibilities
       WHERE club_id = $1 AND id = $2`,
      [clubId, responsibilityId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ResponsibilityListOptions,
  ): Promise<{ rows: ResponsibilityRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.departmentId) {
      add("r.department_id = ?", options.departmentId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`r.title ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ResponsibilityRow>(
        `SELECT r.* FROM dept_responsibilities r
         WHERE ${where}
         ORDER BY r.title, r.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dept_responsibilities r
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
    responsibilityId: string,
    fields: {
      departmentId?: string;
      title?: string;
      description?: string | null;
    },
  ): Promise<ResponsibilityRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, responsibilityId];

    const columns: Record<string, string> = {
      departmentId: "department_id",
      title: "title",
      description: "description",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, responsibilityId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ResponsibilityRow>(
      `UPDATE dept_responsibilities
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
