import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { WorkflowRunStatus } from "../types/index.ts";

export interface WorkflowRunRow {
  id: string;
  club_id: string;
  template_id: string;
  subject_ref: string | null;
  started_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WorkflowRunListOptions {
  templateId?: string;
  status?: string;
  page: number;
  limit: number;
}

const RUN_STATUSES = new Set<WorkflowRunStatus>([
  "running",
  "completed",
  "failed",
  "cancelled",
]);

export function isWorkflowRunStatus(
  value: string,
): value is WorkflowRunStatus {
  return RUN_STATUSES.has(value as WorkflowRunStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toWorkflowRun(row: WorkflowRunRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    templateId: row.template_id,
    subjectRef: row.subject_ref ?? undefined,
    startedAt: iso(row.started_at),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkflowRun = ReturnType<typeof toWorkflowRun>;

export class WorkflowRunRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    templateId: string;
    subjectRef?: string;
    startedAt?: string;
  }): Promise<WorkflowRunRow> {
    const result = await this.db.query<WorkflowRunRow>(
      `INSERT INTO impact_workflow_runs
         (club_id, template_id, subject_ref, started_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.templateId,
        input.subjectRef ?? null,
        input.startedAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workflow run");
    }
    return row;
  }

  async findById(
    clubId: string,
    runId: string,
  ): Promise<WorkflowRunRow | null> {
    const result = await this.db.query<WorkflowRunRow>(
      `SELECT * FROM impact_workflow_runs
       WHERE club_id = $1 AND id = $2`,
      [clubId, runId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WorkflowRunListOptions,
  ): Promise<{ rows: WorkflowRunRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.templateId) {
      add("template_id = ?", options.templateId);
    }
    if (options.status) add("status = ?", options.status);

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<WorkflowRunRow>(
        `SELECT * FROM impact_workflow_runs
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_workflow_runs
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
    runId: string,
    fields: {
      templateId?: string;
      subjectRef?: string | null;
      startedAt?: string | null;
      status?: WorkflowRunStatus;
    },
  ): Promise<WorkflowRunRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, runId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.templateId !== undefined) {
      assign("template_id", fields.templateId);
    }
    if (fields.subjectRef !== undefined) {
      assign("subject_ref", fields.subjectRef);
    }
    if (fields.startedAt !== undefined) {
      assign("started_at", fields.startedAt);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, runId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<WorkflowRunRow>(
      `UPDATE impact_workflow_runs
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
