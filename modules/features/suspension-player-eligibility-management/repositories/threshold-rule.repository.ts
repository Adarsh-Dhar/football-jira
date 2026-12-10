import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ThresholdRuleRow {
  id: string;
  club_id: string;
  competition: string;
  rule_version: string;
  yellow_threshold: number | null;
  ban_matches: number | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ThresholdRuleListOptions {
  competition?: string;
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

export function toThresholdRule(row: ThresholdRuleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    competition: row.competition,
    ruleVersion: row.rule_version,
    yellowThreshold: row.yellow_threshold ?? undefined,
    banMatches: row.ban_matches ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ThresholdRule = ReturnType<typeof toThresholdRule>;

export class ThresholdRuleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    competition: string;
    ruleVersion: string;
    yellowThreshold?: number;
    banMatches?: number;
    status?: string;
  }): Promise<ThresholdRuleRow> {
    const result = await this.db.query<ThresholdRuleRow>(
      `INSERT INTO elig_threshold_rules
         (club_id, competition, rule_version, yellow_threshold,
          ban_matches, status)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'draft'))
       RETURNING *`,
      [
        input.clubId,
        input.competition,
        input.ruleVersion,
        input.yellowThreshold ?? null,
        input.banMatches ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create threshold rule");
    }
    return row;
  }

  async findById(
    clubId: string,
    ruleId: string,
  ): Promise<ThresholdRuleRow | null> {
    const result = await this.db.query<ThresholdRuleRow>(
      `SELECT * FROM elig_threshold_rules
       WHERE club_id = $1 AND id = $2`,
      [clubId, ruleId],
    );
    return result.rows[0] ?? null;
  }

  async findByVersion(
    clubId: string,
    competition: string,
    ruleVersion: string,
  ): Promise<ThresholdRuleRow | null> {
    const result = await this.db.query<ThresholdRuleRow>(
      `SELECT * FROM elig_threshold_rules
       WHERE club_id = $1 AND competition = $2
         AND rule_version = $3
       LIMIT 1`,
      [clubId, competition, ruleVersion],
    );
    return result.rows[0] ?? null;
  }

  /** The single active rule set for a competition, if any. */
  async findActiveForCompetition(
    clubId: string,
    competition: string,
  ): Promise<ThresholdRuleRow | null> {
    const result = await this.db.query<ThresholdRuleRow>(
      `SELECT * FROM elig_threshold_rules
       WHERE club_id = $1 AND competition = $2
         AND status = 'active'
       LIMIT 1`,
      [clubId, competition],
    );
    return result.rows[0] ?? null;
  }

  /** Active rules that must be superseded when a new one activates. */
  async listActiveForCompetition(
    clubId: string,
    competition: string,
  ): Promise<ThresholdRuleRow[]> {
    const result = await this.db.query<ThresholdRuleRow>(
      `SELECT * FROM elig_threshold_rules
       WHERE club_id = $1 AND competition = $2
         AND status = 'active'`,
      [clubId, competition],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: ThresholdRuleListOptions,
  ): Promise<{ rows: ThresholdRuleRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.competition) {
      add("r.competition = ?", options.competition);
    }
    if (options.status) {
      add("r.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ThresholdRuleRow>(
        `SELECT r.* FROM elig_threshold_rules r
         WHERE ${where}
         ORDER BY r.competition, r.rule_version DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_threshold_rules r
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
      competition?: string;
      ruleVersion?: string;
      yellowThreshold?: number | null;
      banMatches?: number | null;
      status?: string;
    },
  ): Promise<ThresholdRuleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, ruleId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.ruleVersion !== undefined) {
      push("rule_version", fields.ruleVersion);
    }
    if (fields.yellowThreshold !== undefined) {
      push("yellow_threshold", fields.yellowThreshold);
    }
    if (fields.banMatches !== undefined) {
      push("ban_matches", fields.banMatches);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, ruleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ThresholdRuleRow>(
      `UPDATE elig_threshold_rules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
