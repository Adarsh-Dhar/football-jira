import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface OnboardingTasksRow {
  id: string;
  club_id: string;
  staff_id: string;
  title: string;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface OnboardingTasksListOptions {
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

export function toOnboardingTasks(row: OnboardingTasksRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    title: row.title ?? undefined,
    dueOn: row.due_on ?? undefined,
    staffName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type OnboardingTasks = ReturnType<typeof toOnboardingTasks>;

export class OnboardingTasksRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    title: string;
    dueOn?: string;
  }): Promise<OnboardingTasksRow> {
    const result = await this.db.query<OnboardingTasksRow>(
      `INSERT INTO hr_onboarding_tasks
         (club_id, staff_id, title, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.title,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create onboarding-tasks record");
    }
    return row;
  }

  async findById(
    clubId: string,
    onboarding_tasksId: string,
  ): Promise<OnboardingTasksRow | null> {
    const result = await this.db.query<OnboardingTasksRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM hr_onboarding_tasks r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.staff_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, onboarding_tasksId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OnboardingTasksListOptions,
  ): Promise<{ rows: OnboardingTasksRow[]; total: number }> {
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
      this.db.query<OnboardingTasksRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM hr_onboarding_tasks r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.staff_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_onboarding_tasks r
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
    onboarding_tasksId: string,
    fields: {
      staffId?: string;
      title?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<OnboardingTasksRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, onboarding_tasksId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, onboarding_tasksId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<OnboardingTasksRow>(
      `UPDATE hr_onboarding_tasks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
