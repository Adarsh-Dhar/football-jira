import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScreeningScheduleRow {
  id: string;
  club_id: string;
  title: string;
  scheduled_on: string | Date;
  audience: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ScreeningScheduleListOptions {
  status?: string;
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

export function toScreeningSchedule(row: ScreeningScheduleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    scheduledOn:
      row.scheduled_on instanceof Date
        ? row.scheduled_on.toISOString().slice(0, 10)
        : String(row.scheduled_on).slice(0, 10),
    audience: row.audience ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScreeningSchedule = ReturnType<typeof toScreeningSchedule>;

export class ScreeningScheduleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    scheduledOn: string;
    audience?: string;
  }): Promise<ScreeningScheduleRow> {
    const result = await this.db.query<ScreeningScheduleRow>(
      `INSERT INTO medp_screening_schedules
         (club_id, title, scheduled_on, audience)
       VALUES ($1, $2, $3::date, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.scheduledOn,
        input.audience ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create screening schedule");
    }
    return row;
  }

  async findById(
    clubId: string,
    scheduleId: string,
  ): Promise<ScreeningScheduleRow | null> {
    const result = await this.db.query<ScreeningScheduleRow>(
      `SELECT * FROM medp_screening_schedules
       WHERE club_id = $1 AND id = $2`,
      [clubId, scheduleId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ScreeningScheduleListOptions,
  ): Promise<{ rows: ScreeningScheduleRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.from) {
      add("scheduled_on >= ?", options.from);
    }
    if (options.to) {
      add("scheduled_on <= ?", options.to);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScreeningScheduleRow>(
        `SELECT * FROM medp_screening_schedules
         WHERE ${where}
         ORDER BY scheduled_on
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_screening_schedules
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
    scheduleId: string,
    fields: {
      title?: string;
      scheduledOn?: string;
      audience?: string | null;
      status?: string;
    },
  ): Promise<ScreeningScheduleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, scheduleId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.scheduledOn !== undefined) {
      params.push(fields.scheduledOn);
      sets.push(`scheduled_on = $${params.length}::date`);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, scheduleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ScreeningScheduleRow>(
      `UPDATE medp_screening_schedules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
