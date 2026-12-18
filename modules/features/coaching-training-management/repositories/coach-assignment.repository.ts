import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedCoachName, joinedSessionName } from "../utils/joined-names.utils.ts";

export interface CoachAssignmentRow {
  id: string;
  club_id: string;
  session_id: string;
  coach_id: string;
  role: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  session_name?: string | null;
  coach_name?: string | null;
}

export interface CoachAssignmentListOptions {
  status?: string;
  sessionId?: string;
  coachId?: string;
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

export function toCoachAssignment(row: CoachAssignmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sessionId: row.session_id,
    sessionName: joinedSessionName(row),
    coachId: row.coach_id,
    coachName: joinedCoachName(row),
    role: row.role ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CoachAssignment = ReturnType<typeof toCoachAssignment>;

export class CoachAssignmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    sessionId: string;
    coachId: string;
    role?: string;
    status?: string;
  }): Promise<CoachAssignmentRow> {
    const result = await this.db.query<CoachAssignmentRow>(
      `INSERT INTO coach_coach_assignments
         (club_id, session_id, coach_id, role, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'assigned'))
       RETURNING *`,
      [
        input.clubId,
        input.sessionId,
        input.coachId,
        input.role ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create coach assignment");
    }
    return row;
  }

  async findById(
    clubId: string,
    assignmentId: string,
  ): Promise<CoachAssignmentRow | null> {
    const result = await this.db.query<CoachAssignmentRow>(
      `SELECT c.*, s.title AS session_name,
              TRIM(co.first_name || ' ' || co.last_name) AS coach_name
       FROM coach_coach_assignments c
       LEFT JOIN coach_sessions s
             ON s.club_id = c.club_id AND s.id = c.session_id
       LEFT JOIN academy_coaches co
             ON co.club_id = c.club_id AND co.id = c.coach_id
       WHERE c.club_id = $1 AND c.id = $2`,
      [clubId, assignmentId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Latest assignment for a session+coach pair regardless of
   * status; callers decide whether a 'declined' row still
   * counts as a duplicate.
   */
  async findBySessionAndCoach(
    clubId: string,
    sessionId: string,
    coachId: string,
  ): Promise<CoachAssignmentRow | null> {
    const result = await this.db.query<CoachAssignmentRow>(
      `SELECT * FROM coach_coach_assignments
       WHERE club_id = $1 AND session_id = $2 AND coach_id = $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, sessionId, coachId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CoachAssignmentListOptions,
  ): Promise<{ rows: CoachAssignmentRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("c.status = ?", options.status);
    }
    if (options.sessionId) {
      add("c.session_id = ?", options.sessionId);
    }
    if (options.coachId) {
      add("c.coach_id = ?", options.coachId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CoachAssignmentRow>(
        `SELECT c.*, s.title AS session_name,
                TRIM(co.first_name || ' ' || co.last_name) AS coach_name
         FROM coach_coach_assignments c
         LEFT JOIN coach_sessions s
               ON s.club_id = c.club_id AND s.id = c.session_id
         LEFT JOIN academy_coaches co
               ON co.club_id = c.club_id AND co.id = c.coach_id
         WHERE ${where}
         ORDER BY c.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_coach_assignments c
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
    assignmentId: string,
    fields: {
      sessionId?: string;
      coachId?: string;
      role?: string | null;
      status?: string;
    },
  ): Promise<CoachAssignmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, assignmentId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.sessionId !== undefined) {
      push("session_id", fields.sessionId);
    }
    if (fields.coachId !== undefined) {
      push("coach_id", fields.coachId);
    }
    if (fields.role !== undefined) {
      push("role", fields.role);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, assignmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CoachAssignmentRow>(
      `UPDATE coach_coach_assignments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
