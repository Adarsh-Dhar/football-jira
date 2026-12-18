import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ShiftsRow {
  id: string;
  club_id: string;
  staff_id: string;
  shift_date: string;
  start_time: string | null;
  end_time: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface ShiftsListOptions {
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

export function toShifts(row: ShiftsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    shiftDate: row.shift_date ?? undefined,
    startTime: row.start_time ?? undefined,
    endTime: row.end_time ?? undefined,
    staffName: row.staff_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Shifts = ReturnType<typeof toShifts>;

export class ShiftsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    shiftDate: string;
    startTime?: string;
    endTime?: string;
  }): Promise<ShiftsRow> {
    const result = await this.db.query<ShiftsRow>(
      `INSERT INTO hr_shifts
         (club_id, staff_id, shift_date, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.shiftDate,
        input.startTime,
        input.endTime,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create shifts record");
    }
    return row;
  }

  async findById(
    clubId: string,
    shiftsId: string,
  ): Promise<ShiftsRow | null> {
    const result = await this.db.query<ShiftsRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM hr_shifts r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.staff_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, shiftsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ShiftsListOptions,
  ): Promise<{ rows: ShiftsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ShiftsRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM hr_shifts r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.staff_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_shifts r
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
    shiftsId: string,
    fields: {
      staffId?: string;
      shiftDate?: string;
      startTime?: string;
      endTime?: string;
    },
  ): Promise<ShiftsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, shiftsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.shiftDate !== undefined) {
      push("shift_date", fields.shiftDate);
    }
    if (fields.startTime !== undefined) {
      push("start_time", fields.startTime);
    }
    if (fields.endTime !== undefined) {
      push("end_time", fields.endTime);
    }

    if (sets.length === 0) {
      return this.findById(clubId, shiftsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ShiftsRow>(
      `UPDATE hr_shifts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
