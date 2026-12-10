import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { WorkflowStep } from "../types/index.ts";
import type { WorkflowTemplateStatus } from "../types/index.ts";

export interface WorkflowTemplateRow {
  id: string;
  club_id: string;
  name: string;
  trigger_event: string | null;
  steps: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WorkflowTemplateListOptions {
  status?: string;
  triggerEvent?: string;
  page: number;
  limit: number;
}

const TEMPLATE_STATUSES = new Set<WorkflowTemplateStatus>([
  "draft",
  "active",
  "retired",
]);

export function isWorkflowTemplateStatus(
  value: string,
): value is WorkflowTemplateStatus {
  return TEMPLATE_STATUSES.has(value as WorkflowTemplateStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function stepsArray(value: unknown): WorkflowStep[] {
  return Array.isArray(value)
    ? (value as WorkflowStep[])
    : [];
}

export function toWorkflowTemplate(row: WorkflowTemplateRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    triggerEvent: row.trigger_event ?? undefined,
    steps: stepsArray(row.steps),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkflowTemplate = ReturnType<typeof toWorkflowTemplate>;

export class WorkflowTemplateRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    triggerEvent?: string;
    steps?: WorkflowStep[];
  }): Promise<WorkflowTemplateRow> {
    const result = await this.db.query<WorkflowTemplateRow>(
      `INSERT INTO impact_workflow_templates
         (club_id, name, trigger_event, steps)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.triggerEvent ?? null,
        JSON.stringify(input.steps ?? []),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workflow template");
    }
    return row;
  }

  async findById(
    clubId: string,
    templateId: string,
  ): Promise<WorkflowTemplateRow | null> {
    const result = await this.db.query<WorkflowTemplateRow>(
      `SELECT * FROM impact_workflow_templates
       WHERE club_id = $1 AND id = $2`,
      [clubId, templateId],
    );
    return result.rows[0] ?? null;
  }

  /** Active templates triggered by the given change type. */
  async listActiveForTrigger(
    clubId: string,
    triggerEvent: string,
  ): Promise<WorkflowTemplateRow[]> {
    const result = await this.db.query<WorkflowTemplateRow>(
      `SELECT * FROM impact_workflow_templates
       WHERE club_id = $1
         AND status = 'active'
         AND (trigger_event = $2 OR trigger_event = '*')
       ORDER BY created_at ASC`,
      [clubId, triggerEvent],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: WorkflowTemplateListOptions,
  ): Promise<{ rows: WorkflowTemplateRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) add("status = ?", options.status);
    if (options.triggerEvent) {
      add("trigger_event = ?", options.triggerEvent);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<WorkflowTemplateRow>(
        `SELECT * FROM impact_workflow_templates
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_workflow_templates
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
    templateId: string,
    fields: {
      name?: string;
      triggerEvent?: string | null;
      steps?: WorkflowStep[];
      status?: WorkflowTemplateStatus;
    },
  ): Promise<WorkflowTemplateRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, templateId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) assign("name", fields.name);
    if (fields.triggerEvent !== undefined) {
      assign("trigger_event", fields.triggerEvent);
    }
    if (fields.steps !== undefined) {
      params.push(JSON.stringify(fields.steps));
      sets.push(`steps = $${params.length}::jsonb`);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, templateId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<WorkflowTemplateRow>(
      `UPDATE impact_workflow_templates
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
