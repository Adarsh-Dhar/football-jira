import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface MemberRow {
  id: string;
  club_id: string;
  department_id: string;
  person_id: string;
  role_title: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
  department_name?: string | null;
}

export interface MemberListOptions {
  departmentId?: string;
  personId?: string;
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

export function toMember(row: MemberRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    departmentId: row.department_id,
    personId: row.person_id,
    roleTitle: row.role_title ?? undefined,
    staffName: row.staff_name ?? undefined,
    departmentName: row.department_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Member = ReturnType<typeof toMember>;

export class MemberRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    departmentId: string;
    personId: string;
    roleTitle?: string;
  }): Promise<MemberRow> {
    const result = await this.db.query<MemberRow>(
      `INSERT INTO dept_members
         (club_id, department_id, person_id, role_title)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.departmentId,
        input.personId,
        input.roleTitle ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create department member");
    }
    return row;
  }

  async findById(
    clubId: string,
    memberId: string,
  ): Promise<MemberRow | null> {
    const result = await this.db.query<MemberRow>(
      `SELECT * FROM dept_members
       WHERE club_id = $1 AND id = $2`,
      [clubId, memberId],
    );
    return result.rows[0] ?? null;
  }

  async findActiveMembership(
    clubId: string,
    departmentId: string,
    personId: string,
  ): Promise<MemberRow | null> {
    const result = await this.db.query<MemberRow>(
      `SELECT * FROM dept_members
       WHERE club_id = $1 AND department_id = $2
         AND person_id = $3 AND status = 'active'
       LIMIT 1`,
      [clubId, departmentId, personId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MemberListOptions,
  ): Promise<{ rows: MemberRow[]; total: number }> {
    const conditions = ["m.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.departmentId) {
      add("m.department_id = ?", options.departmentId);
    }
    if (options.personId) {
      add("m.person_id = ?", options.personId);
    }
    if (options.status) {
      add("m.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MemberRow>(
        `SELECT m.*, s.full_name AS staff_name, d.name AS department_name
         FROM dept_members m
         LEFT JOIN hr_staff s
               ON s.club_id = m.club_id AND s.id = m.person_id
         LEFT JOIN dept_departments d
               ON d.club_id = m.club_id AND d.id = m.department_id
         WHERE ${where}
         ORDER BY m.created_at DESC, m.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dept_members m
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
    memberId: string,
    fields: {
      departmentId?: string;
      personId?: string;
      roleTitle?: string | null;
      status?: string;
    },
  ): Promise<MemberRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, memberId];

    const columns: Record<string, string> = {
      departmentId: "department_id",
      personId: "person_id",
      roleTitle: "role_title",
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
      return this.findById(clubId, memberId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MemberRow>(
      `UPDATE dept_members
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
