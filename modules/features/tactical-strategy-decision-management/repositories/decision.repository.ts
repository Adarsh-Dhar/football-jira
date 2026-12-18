import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedDecisionMakerName } from "../utils/joined-names.utils.ts";

export interface DecisionRow {
  id: string;
  club_id: string;
  title: string;
  context: string | null;
  decided_on: string | Date | null;
  decision_maker_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  decision_maker_name?: string | null;
}

export interface DecisionListOptions {
  status?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export function toDecision(row: DecisionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    context: row.context ?? undefined,
    decidedOn: isoDate(row.decided_on) ?? undefined,
    decisionMakerId: row.decision_maker_id ?? undefined,
    decisionMakerName: joinedDecisionMakerName(row),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Decision = ReturnType<typeof toDecision>;

export class DecisionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    context?: string;
    decidedOn?: string;
    decisionMakerId?: string;
  }): Promise<DecisionRow> {
    const result = await this.db.query<DecisionRow>(
      `INSERT INTO tact_decisions
         (club_id, title, context, decided_on, decision_maker_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.context ?? null,
        input.decidedOn ?? null,
        input.decisionMakerId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create decision");
    }
    return row;
  }

  async findById(
    clubId: string,
    decisionId: string,
  ): Promise<DecisionRow | null> {
    const result = await this.db.query<DecisionRow>(
      `SELECT d.*, st.full_name AS decision_maker_name
       FROM tact_decisions d
       LEFT JOIN hr_staff st
             ON st.club_id = d.club_id AND st.id = d.decision_maker_id
       WHERE d.club_id = $1 AND d.id = $2`,
      [clubId, decisionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DecisionListOptions,
  ): Promise<{ rows: DecisionRow[]; total: number }> {
    const conditions = ["d.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("d.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`d.title ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DecisionRow>(
        `SELECT d.*, st.full_name AS decision_maker_name
         FROM tact_decisions d
         LEFT JOIN hr_staff st
               ON st.club_id = d.club_id AND st.id = d.decision_maker_id
         WHERE ${where}
         ORDER BY d.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_decisions d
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
    decisionId: string,
    fields: {
      title?: string;
      context?: string | null;
      decidedOn?: string | null;
      decisionMakerId?: string | null;
      status?: string;
    },
  ): Promise<DecisionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, decisionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.context !== undefined) {
      push("context", fields.context);
    }
    if (fields.decidedOn !== undefined) {
      push("decided_on", fields.decidedOn);
    }
    if (fields.decisionMakerId !== undefined) {
      push("decision_maker_id", fields.decisionMakerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, decisionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DecisionRow>(
      `UPDATE tact_decisions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
