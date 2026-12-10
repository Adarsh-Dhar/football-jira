import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DecisionOptionRow {
  id: string;
  club_id: string;
  decision_id: string;
  option: string;
  rationale: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DecisionOptionListOptions {
  decisionId?: string;
  search?: string;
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

export function toDecisionOption(row: DecisionOptionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    decisionId: row.decision_id,
    option: row.option,
    rationale: row.rationale ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DecisionOption = ReturnType<typeof toDecisionOption>;

export class DecisionOptionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    decisionId: string;
    option: string;
    rationale?: string;
  }): Promise<DecisionOptionRow> {
    const result = await this.db.query<DecisionOptionRow>(
      `INSERT INTO tact_decision_options
         (club_id, decision_id, option, rationale)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.decisionId,
        input.option,
        input.rationale ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create decision option");
    }
    return row;
  }

  async findById(
    clubId: string,
    optionId: string,
  ): Promise<DecisionOptionRow | null> {
    const result = await this.db.query<DecisionOptionRow>(
      `SELECT * FROM tact_decision_options
       WHERE club_id = $1 AND id = $2`,
      [clubId, optionId],
    );
    return result.rows[0] ?? null;
  }

  async listByDecision(
    clubId: string,
    decisionId: string,
  ): Promise<DecisionOptionRow[]> {
    const result = await this.db.query<DecisionOptionRow>(
      `SELECT * FROM tact_decision_options
       WHERE club_id = $1 AND decision_id = $2
       ORDER BY created_at`,
      [clubId, decisionId],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: DecisionOptionListOptions,
  ): Promise<{ rows: DecisionOptionRow[]; total: number }> {
    const conditions = ["o.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.decisionId) {
      add("o.decision_id = ?", options.decisionId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`o.option ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DecisionOptionRow>(
        `SELECT o.* FROM tact_decision_options o
         WHERE ${where}
         ORDER BY o.created_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_decision_options o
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
    optionId: string,
    fields: {
      option?: string;
      rationale?: string | null;
    },
  ): Promise<DecisionOptionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, optionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.option !== undefined) {
      push("option", fields.option);
    }
    if (fields.rationale !== undefined) {
      push("rationale", fields.rationale);
    }

    if (sets.length === 0) {
      return this.findById(clubId, optionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DecisionOptionRow>(
      `UPDATE tact_decision_options
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
