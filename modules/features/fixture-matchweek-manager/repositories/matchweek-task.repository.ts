import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedMatchweekName } from "../utils/joined-names.utils.ts";

export interface MatchweekTaskRow {
  id: string;
  club_id: string;
  matchweek_id: string;
  title: string;
  department_id: string | null;
  due_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  matchweek_label?: string | null;
}

export interface MatchweekTaskListOptions {
  status?: string;
  matchweekId?: string;
  dueBefore?: string;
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

export function toMatchweekTask(row: MatchweekTaskRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    matchweekId: row.matchweek_id,
    matchweekName: joinedMatchweekName(row),
    title: row.title,
    departmentId: row.department_id ?? undefined,
    dueAt: iso(row.due_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchweekTask = ReturnType<typeof toMatchweekTask>;

export class MatchweekTaskRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    matchweekId: string;
    title: string;
    departmentId?: string;
    dueAt?: string;
  }): Promise<MatchweekTaskRow> {
    const result = await this.db.query<MatchweekTaskRow>(
      `INSERT INTO fixt_matchweek_tasks
         (club_id, matchweek_id, title, department_id, due_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.matchweekId,
        input.title,
        input.departmentId ?? null,
        input.dueAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchweek task");
    }
    return row;
  }

  async findById(
    clubId: string,
    taskId: string,
  ): Promise<MatchweekTaskRow | null> {
    const result = await this.db.query<MatchweekTaskRow>(
      `SELECT t.*, mw.label AS matchweek_label
       FROM fixt_matchweek_tasks t
       LEFT JOIN fixt_matchweeks mw
             ON mw.club_id = t.club_id AND mw.id = t.matchweek_id
       WHERE t.club_id = $1 AND t.id = $2`,
      [clubId, taskId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchweekTaskListOptions,
  ): Promise<{ rows: MatchweekTaskRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("t.status = ?", options.status);
    }
    if (options.matchweekId) {
      add("t.matchweek_id = ?", options.matchweekId);
    }
    if (options.dueBefore) {
      add("t.due_at <= ?", options.dueBefore);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchweekTaskRow>(
        `SELECT t.*, mw.label AS matchweek_label
         FROM fixt_matchweek_tasks t
         LEFT JOIN fixt_matchweeks mw
               ON mw.club_id = t.club_id AND mw.id = t.matchweek_id
         WHERE ${where}
         ORDER BY t.due_at NULLS LAST, t.created_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_matchweek_tasks t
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
      title?: string;
      departmentId?: string | null;
      dueAt?: string | null;
      status?: string;
    },
  ): Promise<MatchweekTaskRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, taskId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.departmentId !== undefined) {
      push("department_id", fields.departmentId);
    }
    if (fields.dueAt !== undefined) {
      push("due_at", fields.dueAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, taskId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchweekTaskRow>(
      `UPDATE fixt_matchweek_tasks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
