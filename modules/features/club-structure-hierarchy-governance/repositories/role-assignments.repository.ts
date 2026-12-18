import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RoleAssignmentsRow {
  id: string;
  club_id: string;
  role_id: string;
  person_id: string;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
  role_name?: string | null;
}

export interface RoleAssignmentsListOptions {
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

export function toRoleAssignments(row: RoleAssignmentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    roleId: row.role_id ?? undefined,
    personId: row.person_id ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    staffName: row.staff_name ?? undefined,
    roleName: row.role_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RoleAssignments = ReturnType<typeof toRoleAssignments>;

export class RoleAssignmentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    roleId: string;
    personId: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<RoleAssignmentsRow> {
    const result = await this.db.query<RoleAssignmentsRow>(
      `INSERT INTO gov_role_assignments
         (club_id, role_id, person_id, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.roleId,
        input.personId,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create role-assignments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    role_assignmentsId: string,
  ): Promise<RoleAssignmentsRow | null> {
    const result = await this.db.query<RoleAssignmentsRow>(
      `SELECT r.*, s.full_name AS staff_name, ro.title AS role_name
       FROM gov_role_assignments r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.person_id
       LEFT JOIN gov_roles ro
             ON ro.club_id = r.club_id AND ro.id = r.role_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, role_assignmentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RoleAssignmentsListOptions,
  ): Promise<{ rows: RoleAssignmentsRow[]; total: number }> {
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
      this.db.query<RoleAssignmentsRow>(
        `SELECT r.*, s.full_name AS staff_name, ro.title AS role_name
         FROM gov_role_assignments r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.person_id
                LEFT JOIN gov_roles ro
                      ON ro.club_id = r.club_id AND ro.id = r.role_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_role_assignments r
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
    role_assignmentsId: string,
    fields: {
      roleId?: string;
      personId?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<RoleAssignmentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, role_assignmentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.roleId !== undefined) {
      push("role_id", fields.roleId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, role_assignmentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RoleAssignmentsRow>(
      `UPDATE gov_role_assignments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
