import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AutomationRulesRow {
  id: string;
  club_id: string;
  title: string;
  trigger_event: string | null;
  definition: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AutomationRulesListOptions {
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

export function toAutomationRules(row: AutomationRulesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    triggerEvent: row.trigger_event ?? undefined,
    definition: row.definition ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AutomationRules = ReturnType<typeof toAutomationRules>;

export class AutomationRulesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    triggerEvent?: string;
    definition?: string;
  }): Promise<AutomationRulesRow> {
    const result = await this.db.query<AutomationRulesRow>(
      `INSERT INTO autom_automation_rules
         (club_id, title, trigger_event, definition)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.triggerEvent,
        input.definition,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create automation-rules record");
    }
    return row;
  }

  async findById(
    clubId: string,
    automation_rulesId: string,
  ): Promise<AutomationRulesRow | null> {
    const result = await this.db.query<AutomationRulesRow>(
      `SELECT * FROM autom_automation_rules
       WHERE club_id = $1 AND id = $2`,
      [clubId, automation_rulesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AutomationRulesListOptions,
  ): Promise<{ rows: AutomationRulesRow[]; total: number }> {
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
      this.db.query<AutomationRulesRow>(
        `SELECT r.* FROM autom_automation_rules r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM autom_automation_rules r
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
    automation_rulesId: string,
    fields: {
      title?: string;
      triggerEvent?: string;
      definition?: string;
      status?: string;
    },
  ): Promise<AutomationRulesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, automation_rulesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.triggerEvent !== undefined) {
      push("trigger_event", fields.triggerEvent);
    }
    if (fields.definition !== undefined) {
      push("definition", fields.definition);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, automation_rulesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AutomationRulesRow>(
      `UPDATE autom_automation_rules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
