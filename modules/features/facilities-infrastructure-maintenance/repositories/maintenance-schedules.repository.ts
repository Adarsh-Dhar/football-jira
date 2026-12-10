import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MaintenanceSchedulesRow {
  id: string;
  club_id: string;
  facility_id: string;
  task: string;
  next_due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MaintenanceSchedulesListOptions {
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

export function toMaintenanceSchedules(row: MaintenanceSchedulesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    facilityId: row.facility_id ?? undefined,
    task: row.task ?? undefined,
    nextDueOn: row.next_due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MaintenanceSchedules = ReturnType<typeof toMaintenanceSchedules>;

export class MaintenanceSchedulesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    facilityId: string;
    task: string;
    nextDueOn?: string;
  }): Promise<MaintenanceSchedulesRow> {
    const result = await this.db.query<MaintenanceSchedulesRow>(
      `INSERT INTO fac_maintenance_schedules
         (club_id, facility_id, task, next_due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.task,
        input.nextDueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create maintenance-schedules record");
    }
    return row;
  }

  async findById(
    clubId: string,
    maintenance_schedulesId: string,
  ): Promise<MaintenanceSchedulesRow | null> {
    const result = await this.db.query<MaintenanceSchedulesRow>(
      `SELECT * FROM fac_maintenance_schedules
       WHERE club_id = $1 AND id = $2`,
      [clubId, maintenance_schedulesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MaintenanceSchedulesListOptions,
  ): Promise<{ rows: MaintenanceSchedulesRow[]; total: number }> {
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
      this.db.query<MaintenanceSchedulesRow>(
        `SELECT r.* FROM fac_maintenance_schedules r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_maintenance_schedules r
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
    maintenance_schedulesId: string,
    fields: {
      facilityId?: string;
      task?: string;
      nextDueOn?: string;
      status?: string;
    },
  ): Promise<MaintenanceSchedulesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, maintenance_schedulesId];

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
    if (fields.nextDueOn !== undefined) {
      push("next_due_on", fields.nextDueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, maintenance_schedulesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MaintenanceSchedulesRow>(
      `UPDATE fac_maintenance_schedules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
