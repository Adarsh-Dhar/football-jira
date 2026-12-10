import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CleaningSchedulesRow {
  id: string;
  club_id: string;
  facility_id: string;
  task: string;
  scheduled_for: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CleaningSchedulesListOptions {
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

export function toCleaningSchedules(row: CleaningSchedulesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    facilityId: row.facility_id ?? undefined,
    task: row.task ?? undefined,
    scheduledFor: row.scheduled_for ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CleaningSchedules = ReturnType<typeof toCleaningSchedules>;

export class CleaningSchedulesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    facilityId: string;
    task: string;
    scheduledFor?: string;
  }): Promise<CleaningSchedulesRow> {
    const result = await this.db.query<CleaningSchedulesRow>(
      `INSERT INTO fac_cleaning_schedules
         (club_id, facility_id, task, scheduled_for)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.task,
        input.scheduledFor,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create cleaning-schedules record");
    }
    return row;
  }

  async findById(
    clubId: string,
    cleaning_schedulesId: string,
  ): Promise<CleaningSchedulesRow | null> {
    const result = await this.db.query<CleaningSchedulesRow>(
      `SELECT * FROM fac_cleaning_schedules
       WHERE club_id = $1 AND id = $2`,
      [clubId, cleaning_schedulesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CleaningSchedulesListOptions,
  ): Promise<{ rows: CleaningSchedulesRow[]; total: number }> {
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
      this.db.query<CleaningSchedulesRow>(
        `SELECT r.* FROM fac_cleaning_schedules r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_cleaning_schedules r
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
    cleaning_schedulesId: string,
    fields: {
      facilityId?: string;
      task?: string;
      scheduledFor?: string;
      status?: string;
    },
  ): Promise<CleaningSchedulesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, cleaning_schedulesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.task !== undefined) {
      push("task", fields.task);
    }
    if (fields.scheduledFor !== undefined) {
      push("scheduled_for", fields.scheduledFor);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, cleaning_schedulesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CleaningSchedulesRow>(
      `UPDATE fac_cleaning_schedules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
