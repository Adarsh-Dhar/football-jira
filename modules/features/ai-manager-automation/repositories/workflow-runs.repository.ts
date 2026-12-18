import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface WorkflowRunsRow {
  id: string;
  club_id: string;
  title: string;
  rule_id: string | null;
  subject_id: string | null;
  started_at: string | null;
  finished_at: string | null;
  status: string;
  dedupe_key?: string | null;
  attempts?: number;
  last_error?: string | null;
  result?: unknown;
  created_at: string | Date;
  updated_at: string | Date;
  rule_name?: string | null;
}

export interface WorkflowRunsListOptions {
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

export function toWorkflowRuns(row: WorkflowRunsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    ruleId: row.rule_id ?? undefined,
    subjectId: row.subject_id ?? undefined,
    startedAt: iso(row.started_at) ?? undefined,
    finishedAt: iso(row.finished_at) ?? undefined,
    status: row.status,
    dedupeKey: row.dedupe_key ?? undefined,
    attempts: row.attempts ?? undefined,
    lastError: row.last_error ?? undefined,
    result: row.result ?? undefined,
    ruleName: row.rule_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkflowRuns = ReturnType<typeof toWorkflowRuns>;

export class WorkflowRunsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    ruleId?: string;
    subjectId?: string;
    startedAt?: string;
    finishedAt?: string;
    dedupeKey?: string;
  }): Promise<WorkflowRunsRow> {
    const result = await this.db.query<WorkflowRunsRow>(
      `INSERT INTO autom_workflow_runs
         (club_id, title, rule_id, subject_id, started_at, finished_at,
          dedupe_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.ruleId,
        input.subjectId,
        input.startedAt,
        input.finishedAt,
        input.dedupeKey ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workflow-runs record");
    }
    return row;
  }

  async findById(
    clubId: string,
    workflow_runsId: string,
  ): Promise<WorkflowRunsRow | null> {
    const result = await this.db.query<WorkflowRunsRow>(
      `SELECT r.*, ru.title AS rule_name
       FROM autom_workflow_runs r
       LEFT JOIN autom_automation_rules ru
             ON ru.club_id = r.club_id AND ru.id = r.rule_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, workflow_runsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WorkflowRunsListOptions,
  ): Promise<{ rows: WorkflowRunsRow[]; total: number }> {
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
      this.db.query<WorkflowRunsRow>(
        `SELECT r.*, ru.title AS rule_name
         FROM autom_workflow_runs r
       LEFT JOIN autom_automation_rules ru
                      ON ru.club_id = r.club_id AND ru.id = r.rule_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM autom_workflow_runs r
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
    workflow_runsId: string,
    fields: {
      title?: string;
      ruleId?: string;
      subjectId?: string;
      startedAt?: string;
      finishedAt?: string;
      status?: string;
      result?: unknown;
      lastError?: string | null;
      incrementAttempts?: boolean;
    },
  ): Promise<WorkflowRunsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, workflow_runsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.ruleId !== undefined) {
      push("rule_id", fields.ruleId);
    }
    if (fields.subjectId !== undefined) {
      push("subject_id", fields.subjectId);
    }
    if (fields.startedAt !== undefined) {
      push("started_at", fields.startedAt);
    }
    if (fields.finishedAt !== undefined || fields.status === "completed" || fields.status === "failed") {
      push("finished_at", fields.finishedAt ?? new Date().toISOString());
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.result !== undefined) {
      params.push(JSON.stringify(fields.result));
      sets.push(`result = $${params.length}::jsonb`);
    }
    if (fields.lastError !== undefined) {
      push("last_error", fields.lastError);
    }
    if (fields.incrementAttempts) {
      sets.push("attempts = attempts + 1");
    }

    if (sets.length === 0) {
      return this.findById(clubId, workflow_runsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<WorkflowRunsRow>(
      `UPDATE autom_workflow_runs
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
