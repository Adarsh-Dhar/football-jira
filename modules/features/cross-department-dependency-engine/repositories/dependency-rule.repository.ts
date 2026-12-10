import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DepDependencyRuleRow {
  id: string;
  club_id: string;
  title: string;
  event_type_id: string | null;
  department_id: string | null;
  task_template: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DependencyRuleListOptions {
  status?: string;
  eventTypeId?: string;
  departmentId?: string;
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

export function toDependencyRule(row: DepDependencyRuleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    eventTypeId: row.event_type_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    taskTemplate: row.task_template ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DepDependencyRule = ReturnType<typeof toDependencyRule>;

export class DependencyRuleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    eventTypeId?: string;
    departmentId?: string;
    taskTemplate?: string;
  }): Promise<DepDependencyRuleRow> {
    const result = await this.db.query<DepDependencyRuleRow>(
      `INSERT INTO dep_dependency_rules
         (club_id, title, event_type_id, department_id, task_template)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.eventTypeId ?? null,
        input.departmentId ?? null,
        input.taskTemplate ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create dependency rule");
    }
    return row;
  }

  async findById(
    clubId: string,
    ruleId: string,
  ): Promise<DepDependencyRuleRow | null> {
    const result = await this.db.query<DepDependencyRuleRow>(
      `SELECT * FROM dep_dependency_rules
       WHERE club_id = $1 AND id = $2`,
      [clubId, ruleId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DependencyRuleListOptions,
  ): Promise<{ rows: DepDependencyRuleRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.eventTypeId) {
      add("event_type_id = ?", options.eventTypeId);
    }
    if (options.departmentId) {
      add("department_id = ?", options.departmentId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DepDependencyRuleRow>(
        `SELECT * FROM dep_dependency_rules
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dep_dependency_rules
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
    ruleId: string,
    fields: {
      title?: string;
      eventTypeId?: string;
      departmentId?: string;
      taskTemplate?: string;
      status?: string;
    },
  ): Promise<DepDependencyRuleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, ruleId];

    const columns: Record<string, string> = {
      title: "title",
      eventTypeId: "event_type_id",
      departmentId: "department_id",
      taskTemplate: "task_template",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, ruleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DepDependencyRuleRow>(
      `UPDATE dep_dependency_rules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Active rules triggered by a given event type. */
  async listActiveByEventType(
    clubId: string,
    eventTypeId: string,
  ): Promise<DepDependencyRuleRow[]> {
    const result = await this.db.query<DepDependencyRuleRow>(
      `SELECT * FROM dep_dependency_rules
       WHERE club_id = $1 AND event_type_id = $2
         AND status = 'active'
       ORDER BY created_at`,
      [clubId, eventTypeId],
    );
    return result.rows;
  }
}
