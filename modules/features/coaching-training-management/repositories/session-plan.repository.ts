import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedSessionName } from "../utils/joined-names.utils.ts";

export interface SessionPlanRow {
  id: string;
  club_id: string;
  session_id: string;
  objectives: string | null;
  drills: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  session_name?: string | null;
}

export interface SessionPlanListOptions {
  status?: string;
  sessionId?: string;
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

export function toSessionPlan(row: SessionPlanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sessionId: row.session_id,
    sessionName: joinedSessionName(row),
    objectives: row.objectives ?? undefined,
    drills: row.drills ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SessionPlan = ReturnType<typeof toSessionPlan>;

export class SessionPlanRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    sessionId: string;
    objectives?: string;
    drills?: unknown;
  }): Promise<SessionPlanRow> {
    const result = await this.db.query<SessionPlanRow>(
      `INSERT INTO coach_session_plans
         (club_id, session_id, objectives, drills)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.sessionId,
        input.objectives ?? null,
        input.drills ? JSON.stringify(input.drills) : null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create session plan");
    }
    return row;
  }

  async findById(
    clubId: string,
    planId: string,
  ): Promise<SessionPlanRow | null> {
    const result = await this.db.query<SessionPlanRow>(
      `SELECT p.*, s.title AS session_name
       FROM coach_session_plans p
       LEFT JOIN coach_sessions s
             ON s.club_id = p.club_id AND s.id = p.session_id
       WHERE p.club_id = $1 AND p.id = $2`,
      [clubId, planId],
    );
    return result.rows[0] ?? null;
  }

  async findBySessionId(
    clubId: string,
    sessionId: string,
  ): Promise<SessionPlanRow | null> {
    const result = await this.db.query<SessionPlanRow>(
      `SELECT * FROM coach_session_plans
       WHERE club_id = $1 AND session_id = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, sessionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SessionPlanListOptions,
  ): Promise<{ rows: SessionPlanRow[]; total: number }> {
    const conditions = ["p.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("p.status = ?", options.status);
    }
    if (options.sessionId) {
      add("p.session_id = ?", options.sessionId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SessionPlanRow>(
        `SELECT p.*, s.title AS session_name
         FROM coach_session_plans p
         LEFT JOIN coach_sessions s
               ON s.club_id = p.club_id AND s.id = p.session_id
         WHERE ${where}
         ORDER BY p.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_session_plans p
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
    planId: string,
    fields: {
      sessionId?: string;
      objectives?: string | null;
      drills?: unknown;
      status?: string;
    },
  ): Promise<SessionPlanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, planId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.sessionId !== undefined) {
      push("session_id", fields.sessionId);
    }
    if (fields.objectives !== undefined) {
      push("objectives", fields.objectives);
    }
    if (fields.drills !== undefined) {
      params.push(fields.drills ? JSON.stringify(fields.drills) : null);
      sets.push(`drills = $${params.length}::jsonb`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, planId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SessionPlanRow>(
      `UPDATE coach_session_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
