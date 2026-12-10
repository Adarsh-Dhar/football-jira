import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { RuleStatus } from "../types/index.ts";

export interface ImpactRuleRow {
  id: string;
  club_id: string;
  name: string;
  trigger_event: string;
  condition: unknown;
  actions: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RuleListOptions {
  status?: string;
  triggerEvent?: string;
  page: number;
  limit: number;
}

const RULE_STATUSES = new Set<RuleStatus>(["active", "disabled"]);

export function isRuleStatus(value: string): value is RuleStatus {
  return RULE_STATUSES.has(value as RuleStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function jsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function toRule(row: ImpactRuleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    triggerEvent: row.trigger_event,
    condition: jsonObject(row.condition),
    actions: jsonObject(row.actions),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ImpactRule = ReturnType<typeof toRule>;

export class RuleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    triggerEvent: string;
    condition?: Record<string, unknown>;
    actions?: Record<string, unknown>;
  }): Promise<ImpactRuleRow> {
    const result = await this.db.query<ImpactRuleRow>(
      `INSERT INTO impact_rules
         (club_id, name, trigger_event, condition, actions)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.triggerEvent,
        JSON.stringify(input.condition ?? {}),
        JSON.stringify(input.actions ?? {}),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create impact rule");
    }
    return row;
  }

  async findById(
    clubId: string,
    ruleId: string,
  ): Promise<ImpactRuleRow | null> {
    const result = await this.db.query<ImpactRuleRow>(
      `SELECT * FROM impact_rules
       WHERE club_id = $1 AND id = $2`,
      [clubId, ruleId],
    );
    return result.rows[0] ?? null;
  }

  /** Active rules whose trigger matches the event change type. */
  async listActiveForTrigger(
    clubId: string,
    triggerEvent: string,
  ): Promise<ImpactRuleRow[]> {
    const result = await this.db.query<ImpactRuleRow>(
      `SELECT * FROM impact_rules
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
    options: RuleListOptions,
  ): Promise<{ rows: ImpactRuleRow[]; total: number }> {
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
      this.db.query<ImpactRuleRow>(
        `SELECT * FROM impact_rules
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_rules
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
      name?: string;
      triggerEvent?: string;
      condition?: Record<string, unknown>;
      actions?: Record<string, unknown>;
      status?: RuleStatus;
    },
  ): Promise<ImpactRuleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, ruleId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) assign("name", fields.name);
    if (fields.triggerEvent !== undefined) {
      assign("trigger_event", fields.triggerEvent);
    }
    if (fields.condition !== undefined) {
      params.push(JSON.stringify(fields.condition));
      sets.push(`condition = $${params.length}::jsonb`);
    }
    if (fields.actions !== undefined) {
      params.push(JSON.stringify(fields.actions));
      sets.push(`actions = $${params.length}::jsonb`);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, ruleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ImpactRuleRow>(
      `UPDATE impact_rules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
