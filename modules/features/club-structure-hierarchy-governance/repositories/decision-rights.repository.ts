import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DecisionRightsRow {
  id: string;
  club_id: string;
  decision_type: string;
  role_id: string;
  approval_level: number | null;
  limit_amount: number | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DecisionRightsListOptions {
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

export function toDecisionRights(row: DecisionRightsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    decisionType: row.decision_type ?? undefined,
    roleId: row.role_id ?? undefined,
    approvalLevel: row.approval_level == null ? undefined : Number(row.approval_level),
    limitAmount: row.limit_amount == null ? undefined : Number(row.limit_amount),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DecisionRights = ReturnType<typeof toDecisionRights>;

export class DecisionRightsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    decisionType: string;
    roleId: string;
    approvalLevel?: number;
    limitAmount?: number;
  }): Promise<DecisionRightsRow> {
    const result = await this.db.query<DecisionRightsRow>(
      `INSERT INTO gov_decision_rights
         (club_id, decision_type, role_id, approval_level, limit_amount)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.decisionType,
        input.roleId,
        input.approvalLevel,
        input.limitAmount,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create decision-rights record");
    }
    return row;
  }

  async findById(
    clubId: string,
    decision_rightsId: string,
  ): Promise<DecisionRightsRow | null> {
    const result = await this.db.query<DecisionRightsRow>(
      `SELECT * FROM gov_decision_rights
       WHERE club_id = $1 AND id = $2`,
      [clubId, decision_rightsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DecisionRightsListOptions,
  ): Promise<{ rows: DecisionRightsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DecisionRightsRow>(
        `SELECT r.* FROM gov_decision_rights r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_decision_rights r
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
    decision_rightsId: string,
    fields: {
      decisionType?: string;
      roleId?: string;
      approvalLevel?: number;
      limitAmount?: number;
    },
  ): Promise<DecisionRightsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, decision_rightsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.decisionType !== undefined) {
      push("decision_type", fields.decisionType);
    }
    if (fields.roleId !== undefined) {
      push("role_id", fields.roleId);
    }
    if (fields.approvalLevel !== undefined) {
      push("approval_level", fields.approvalLevel);
    }
    if (fields.limitAmount !== undefined) {
      push("limit_amount", fields.limitAmount);
    }

    if (sets.length === 0) {
      return this.findById(clubId, decision_rightsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DecisionRightsRow>(
      `UPDATE gov_decision_rights
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
