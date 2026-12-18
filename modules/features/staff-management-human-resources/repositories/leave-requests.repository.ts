import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface LeaveRequestsRow {
  id: string;
  club_id: string;
  staff_id: string;
  starts_on: string;
  ends_on: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface LeaveRequestsListOptions {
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

export function toLeaveRequests(row: LeaveRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    staffName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type LeaveRequests = ReturnType<typeof toLeaveRequests>;

export class LeaveRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    startsOn: string;
    endsOn: string;
  }): Promise<LeaveRequestsRow> {
    const result = await this.db.query<LeaveRequestsRow>(
      `INSERT INTO hr_leave_requests
         (club_id, staff_id, starts_on, ends_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create leave-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    leave_requestsId: string,
  ): Promise<LeaveRequestsRow | null> {
    const result = await this.db.query<LeaveRequestsRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM hr_leave_requests r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.staff_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, leave_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: LeaveRequestsListOptions,
  ): Promise<{ rows: LeaveRequestsRow[]; total: number }> {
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
      this.db.query<LeaveRequestsRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM hr_leave_requests r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.staff_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_leave_requests r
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
    leave_requestsId: string,
    fields: {
      staffId?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<LeaveRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, leave_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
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
      return this.findById(clubId, leave_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<LeaveRequestsRow>(
      `UPDATE hr_leave_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
