import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CompetitionRulesRow {
  id: string;
  club_id: string;
  competition: string;
  rule_key: string;
  version: string;
  rule_data: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CompetitionRulesListOptions {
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

export function toCompetitionRules(row: CompetitionRulesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    competition: row.competition ?? undefined,
    ruleKey: row.rule_key ?? undefined,
    version: row.version ?? undefined,
    ruleData: row.rule_data ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CompetitionRules = ReturnType<typeof toCompetitionRules>;

export class CompetitionRulesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    competition: string;
    ruleKey: string;
    version: string;
    ruleData?: string;
  }): Promise<CompetitionRulesRow> {
    const result = await this.db.query<CompetitionRulesRow>(
      `INSERT INTO comp_competition_rules
         (club_id, competition, rule_key, version, rule_data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.competition,
        input.ruleKey,
        input.version,
        input.ruleData,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create competition-rules record");
    }
    return row;
  }

  async findById(
    clubId: string,
    competition_rulesId: string,
  ): Promise<CompetitionRulesRow | null> {
    const result = await this.db.query<CompetitionRulesRow>(
      `SELECT * FROM comp_competition_rules
       WHERE club_id = $1 AND id = $2`,
      [clubId, competition_rulesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CompetitionRulesListOptions,
  ): Promise<{ rows: CompetitionRulesRow[]; total: number }> {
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
      this.db.query<CompetitionRulesRow>(
        `SELECT r.* FROM comp_competition_rules r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_competition_rules r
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
    competition_rulesId: string,
    fields: {
      competition?: string;
      ruleKey?: string;
      version?: string;
      ruleData?: string;
      status?: string;
    },
  ): Promise<CompetitionRulesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, competition_rulesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.ruleKey !== undefined) {
      push("rule_key", fields.ruleKey);
    }
    if (fields.version !== undefined) {
      push("version", fields.version);
    }
    if (fields.ruleData !== undefined) {
      push("rule_data", fields.ruleData);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, competition_rulesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CompetitionRulesRow>(
      `UPDATE comp_competition_rules
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
