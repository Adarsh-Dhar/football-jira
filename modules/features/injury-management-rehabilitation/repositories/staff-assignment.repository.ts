import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StaffAssignmentRow {
  id: string;
  club_id: string;
  injury_id: string;
  staff_id: string;
  responsibility: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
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

export function toStaffAssignment(row: StaffAssignmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    staffId: row.staff_id,
    responsibility: row.responsibility,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type StaffAssignment = ReturnType<typeof toStaffAssignment>;

export interface StaffAssignmentListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class StaffAssignmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    staffId: string;
    responsibility?: string | null;
  }): Promise<StaffAssignmentRow> {
    const result = await this.db.query<StaffAssignmentRow>(
      `INSERT INTO injury_staff_assignments
         (club_id, injury_id, staff_id, responsibility)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.staffId,
      input.responsibility
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create staffAssignment");
    }
    return row;
  }

  async findById(
    clubId: string,
    staffAssignmentId: string,
  ): Promise<StaffAssignmentRow | null> {
    const result = await this.db.query<StaffAssignmentRow>(
      `SELECT * FROM injury_staff_assignments
       WHERE club_id = $1 AND id = $2`,
      [clubId, staffAssignmentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StaffAssignmentListOptions,
  ): Promise<{ rows: StaffAssignmentRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<StaffAssignmentRow>(
        `SELECT x.* FROM injury_staff_assignments x
         WHERE ${where}
         ORDER BY x.created_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_staff_assignments x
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
    staffAssignmentId: string,
    fields: {
    injuryId?: string | null;
    staffId?: string | null;
    responsibility?: string | null;
    status?: string | null;
    },
  ): Promise<StaffAssignmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, staffAssignmentId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.staffId !== undefined) {
      params.push(fields.staffId);
      sets.push(`staff_id = $${params.length}`);
    }
    if (fields.responsibility !== undefined) {
      params.push(fields.responsibility);
      sets.push(`responsibility = $${params.length}`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, staffAssignmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<StaffAssignmentRow>(
      `UPDATE injury_staff_assignments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
