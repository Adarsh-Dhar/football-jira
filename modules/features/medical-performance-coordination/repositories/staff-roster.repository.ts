import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StaffRosterRow {
  id: string;
  club_id: string;
  staff_id: string;
  shift_date: string | Date;
  role: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface StaffRosterListOptions {
  staffId?: string;
  from?: string;
  to?: string;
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

export function toStaffRosterEntry(row: StaffRosterRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id,
    shiftDate:
      row.shift_date instanceof Date
        ? row.shift_date.toISOString().slice(0, 10)
        : String(row.shift_date).slice(0, 10),
    role: row.role ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type StaffRosterEntry = ReturnType<typeof toStaffRosterEntry>;

export class StaffRosterRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    shiftDate: string;
    role?: string;
  }): Promise<StaffRosterRow> {
    const result = await this.db.query<StaffRosterRow>(
      `INSERT INTO medp_staff_rosters
         (club_id, staff_id, shift_date, role)
       VALUES ($1, $2, $3::date, $4)
       RETURNING *`,
      [input.clubId, input.staffId, input.shiftDate, input.role ?? null],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create staff roster entry");
    }
    return row;
  }

  async findById(
    clubId: string,
    entryId: string,
  ): Promise<StaffRosterRow | null> {
    const result = await this.db.query<StaffRosterRow>(
      `SELECT * FROM medp_staff_rosters
       WHERE club_id = $1 AND id = $2`,
      [clubId, entryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StaffRosterListOptions,
  ): Promise<{ rows: StaffRosterRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.staffId) {
      add("staff_id = ?", options.staffId);
    }
    if (options.from) {
      add("shift_date >= ?", options.from);
    }
    if (options.to) {
      add("shift_date <= ?", options.to);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<StaffRosterRow>(
        `SELECT * FROM medp_staff_rosters
         WHERE ${where}
         ORDER BY shift_date, staff_id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_staff_rosters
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
    entryId: string,
    fields: {
      staffId?: string;
      shiftDate?: string;
      role?: string | null;
    },
  ): Promise<StaffRosterRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, entryId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.shiftDate !== undefined) {
      params.push(fields.shiftDate);
      sets.push(`shift_date = $${params.length}::date`);
    }
    if (fields.role !== undefined) {
      push("role", fields.role);
    }

    if (sets.length === 0) {
      return this.findById(clubId, entryId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<StaffRosterRow>(
      `UPDATE medp_staff_rosters
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
