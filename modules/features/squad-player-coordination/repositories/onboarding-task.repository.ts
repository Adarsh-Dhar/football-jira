import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface OnboardingTaskRow {
  id: string;
  club_id: string;
  player_id: string;
  department: string;
  title: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface OnboardingTaskListOptions {
  status?: string;
  playerId?: string;
  department?: string;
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

export function toOnboardingTask(row: OnboardingTaskRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: row.player_name ?? undefined,
    department: row.department,
    title: row.title,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type OnboardingTask = ReturnType<typeof toOnboardingTask>;

export class OnboardingTaskRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    department: string;
    title: string;
    status?: string;
  }): Promise<OnboardingTaskRow> {
    const result = await this.db.query<OnboardingTaskRow>(
      `INSERT INTO squad_onboarding_tasks
         (club_id, player_id, department, title, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'open'))
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.department,
        input.title,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create onboarding task");
    }
    return row;
  }

  async findById(
    clubId: string,
    taskId: string,
  ): Promise<OnboardingTaskRow | null> {
    const result = await this.db.query<OnboardingTaskRow>(
      `SELECT t.*, p.full_name AS player_name
       FROM squad_onboarding_tasks t
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.player_id
       WHERE t.club_id = $1 AND t.id = $2`,
      [clubId, taskId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OnboardingTaskListOptions,
  ): Promise<{ rows: OnboardingTaskRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("t.status = ?", options.status);
    }
    if (options.playerId) {
      add("t.player_id = ?", options.playerId);
    }
    if (options.department) {
      add("t.department = ?", options.department);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<OnboardingTaskRow>(
        `SELECT t.*, p.full_name AS player_name
         FROM squad_onboarding_tasks t
         LEFT JOIN squad_players p
               ON p.club_id = t.club_id AND p.id = t.player_id
         WHERE ${where}
         ORDER BY t.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_onboarding_tasks t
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
    taskId: string,
    fields: {
      department?: string;
      title?: string;
      status?: string;
    },
  ): Promise<OnboardingTaskRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, taskId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.department !== undefined) {
      push("department", fields.department);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, taskId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<OnboardingTaskRow>(
      `UPDATE squad_onboarding_tasks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
