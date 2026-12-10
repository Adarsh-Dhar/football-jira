import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RetirementTransitionRow {
  id: string;
  club_id: string;
  player_id: string;
  plan_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RetirementTransitionListOptions {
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

export function toRetirementTransition(row: RetirementTransitionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    planRef: row.plan_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RetirementTransition = ReturnType<typeof toRetirementTransition>;

export class RetirementTransitionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    planRef?: string;
  }): Promise<RetirementTransitionRow> {
    const result = await this.db.query<RetirementTransitionRow>(
      `INSERT INTO welf_retirement_transition
         (club_id, player_id, plan_ref)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.planRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create retirement-transition record");
    }
    return row;
  }

  async findById(
    clubId: string,
    retirement_transitionId: string,
  ): Promise<RetirementTransitionRow | null> {
    const result = await this.db.query<RetirementTransitionRow>(
      `SELECT * FROM welf_retirement_transition
       WHERE club_id = $1 AND id = $2`,
      [clubId, retirement_transitionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RetirementTransitionListOptions,
  ): Promise<{ rows: RetirementTransitionRow[]; total: number }> {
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
      this.db.query<RetirementTransitionRow>(
        `SELECT r.* FROM welf_retirement_transition r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_retirement_transition r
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
    retirement_transitionId: string,
    fields: {
      playerId?: string;
      planRef?: string;
      status?: string;
    },
  ): Promise<RetirementTransitionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, retirement_transitionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.planRef !== undefined) {
      push("plan_ref", fields.planRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, retirement_transitionId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RetirementTransitionRow>(
      `UPDATE welf_retirement_transition
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
