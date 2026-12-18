import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StaffRow {
  id: string;
  club_id: string;
  full_name: string;
  job_title: string;
  department_id: string | null;
  start_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  department_name?: string | null;
}

export interface StaffListOptions {
  status?: string;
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

export function toStaff(row: StaffRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fullName: row.full_name ?? undefined,
    jobTitle: row.job_title ?? undefined,
    departmentId: row.department_id ?? undefined,
    departmentName: row.department_name ?? undefined,
    startOn: row.start_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Staff = ReturnType<typeof toStaff>;

export class StaffRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fullName: string;
    jobTitle: string;
    departmentId?: string;
    startOn?: string;
  }): Promise<StaffRow> {
    const result = await this.db.query<StaffRow>(
      `INSERT INTO hr_staff
         (club_id, full_name, job_title, department_id, start_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.fullName,
        input.jobTitle,
        input.departmentId,
        input.startOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create staff record");
    }
    return row;
  }

  async findById(
    clubId: string,
    staffId: string,
  ): Promise<StaffRow | null> {
    const result = await this.db.query<StaffRow>(
      `SELECT r.*, d.name AS department_name
       FROM hr_staff r
       LEFT JOIN dept_departments d
             ON d.club_id = r.club_id AND d.id = r.department_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, staffId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StaffListOptions,
  ): Promise<{ rows: StaffRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    if (options.search) {
      conditions.push(`r.full_name ILIKE $${params.length + 1}`);
      params.push(`%${options.search}%`);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<StaffRow>(
        `SELECT r.*, d.name AS department_name
         FROM hr_staff r
         LEFT JOIN dept_departments d
               ON d.club_id = r.club_id AND d.id = r.department_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_staff r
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
    staffId: string,
    fields: {
      fullName?: string;
      jobTitle?: string;
      departmentId?: string;
      startOn?: string;
      status?: string;
    },
  ): Promise<StaffRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, staffId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fullName !== undefined) {
      push("full_name", fields.fullName);
    }
    if (fields.jobTitle !== undefined) {
      push("job_title", fields.jobTitle);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.startOn !== undefined) {
      push("start_on", fields.startOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, staffId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<StaffRow>(
      `UPDATE hr_staff
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
