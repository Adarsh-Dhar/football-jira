import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { AffectedModuleStatus } from "../types/index.ts";

export interface AffectedModuleRow {
  id: string;
  club_id: string;
  assessment_id: string;
  module_key: string;
  impact_description: string | null;
  required_action: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AffectedModuleListOptions {
  assessmentId?: string;
  moduleKey?: string;
  status?: string;
  page: number;
  limit: number;
}

const AFFECTED_MODULE_STATUSES = new Set<AffectedModuleStatus>([
  "pending",
  "acknowledged",
  "resolved",
]);

export function isAffectedModuleStatus(
  value: string,
): value is AffectedModuleStatus {
  return AFFECTED_MODULE_STATUSES.has(
    value as AffectedModuleStatus,
  );
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toAffectedModule(row: AffectedModuleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    assessmentId: row.assessment_id,
    moduleKey: row.module_key,
    impactDescription: row.impact_description ?? undefined,
    requiredAction: row.required_action ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AffectedModule = ReturnType<typeof toAffectedModule>;

export class AffectedModuleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    assessmentId: string;
    moduleKey: string;
    impactDescription?: string;
    requiredAction?: string;
  }): Promise<AffectedModuleRow> {
    const result = await this.db.query<AffectedModuleRow>(
      `INSERT INTO impact_affected_modules
         (club_id, assessment_id, module_key,
          impact_description, required_action)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.assessmentId,
        input.moduleKey,
        input.impactDescription ?? null,
        input.requiredAction ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create affected module record");
    }
    return row;
  }

  async findById(
    clubId: string,
    moduleId: string,
  ): Promise<AffectedModuleRow | null> {
    const result = await this.db.query<AffectedModuleRow>(
      `SELECT * FROM impact_affected_modules
       WHERE club_id = $1 AND id = $2`,
      [clubId, moduleId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AffectedModuleListOptions,
  ): Promise<{ rows: AffectedModuleRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.assessmentId) {
      add("assessment_id = ?", options.assessmentId);
    }
    if (options.moduleKey) add("module_key = ?", options.moduleKey);
    if (options.status) add("status = ?", options.status);

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AffectedModuleRow>(
        `SELECT * FROM impact_affected_modules
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_affected_modules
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
    moduleId: string,
    fields: {
      moduleKey?: string;
      impactDescription?: string | null;
      requiredAction?: string | null;
      status?: AffectedModuleStatus;
    },
  ): Promise<AffectedModuleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, moduleId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.moduleKey !== undefined) {
      assign("module_key", fields.moduleKey);
    }
    if (fields.impactDescription !== undefined) {
      assign("impact_description", fields.impactDescription);
    }
    if (fields.requiredAction !== undefined) {
      assign("required_action", fields.requiredAction);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, moduleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AffectedModuleRow>(
      `UPDATE impact_affected_modules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
