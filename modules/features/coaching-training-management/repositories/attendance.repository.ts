import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName, joinedSessionName } from "../utils/joined-names.utils.ts";

export interface AttendanceRow {
  id: string;
  club_id: string;
  session_id: string;
  player_id: string;
  note: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  session_name?: string | null;
  player_name?: string | null;
}

export interface AttendanceListOptions {
  status?: string;
  sessionId?: string;
  playerId?: string;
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

export function toAttendance(row: AttendanceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sessionId: row.session_id,
    sessionName: joinedSessionName(row),
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    note: row.note ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Attendance = ReturnType<typeof toAttendance>;

export class AttendanceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    sessionId: string;
    playerId: string;
    note?: string;
    status?: string;
  }): Promise<AttendanceRow> {
    const result = await this.db.query<AttendanceRow>(
      `INSERT INTO coach_attendance
         (club_id, session_id, player_id, note, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'expected'))
       RETURNING *`,
      [
        input.clubId,
        input.sessionId,
        input.playerId,
        input.note ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record attendance");
    }
    return row;
  }

  async findById(
    clubId: string,
    attendanceId: string,
  ): Promise<AttendanceRow | null> {
    const result = await this.db.query<AttendanceRow>(
      `SELECT a.*,
              s.title AS session_name,
              COALESCE(p.full_name,
                       NULLIF(TRIM(ap.first_name || ' ' || ap.last_name), ''))
                AS player_name
       FROM coach_attendance a
       LEFT JOIN coach_sessions s
             ON s.club_id = a.club_id AND s.id = a.session_id
       LEFT JOIN squad_players p
             ON p.club_id = a.club_id AND p.id = a.player_id
       LEFT JOIN academy_players ap
             ON ap.club_id = a.club_id AND ap.id = a.player_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, attendanceId],
    );
    return result.rows[0] ?? null;
  }

  async findBySessionAndPlayer(
    clubId: string,
    sessionId: string,
    playerId: string,
  ): Promise<AttendanceRow | null> {
    const result = await this.db.query<AttendanceRow>(
      `SELECT * FROM coach_attendance
       WHERE club_id = $1 AND session_id = $2 AND player_id = $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, sessionId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AttendanceListOptions,
  ): Promise<{ rows: AttendanceRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("a.status = ?", options.status);
    }
    if (options.sessionId) {
      add("a.session_id = ?", options.sessionId);
    }
    if (options.playerId) {
      add("a.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AttendanceRow>(
        `SELECT a.*,
                s.title AS session_name,
                COALESCE(p.full_name,
                         NULLIF(TRIM(ap.first_name || ' ' || ap.last_name), ''))
                  AS player_name
         FROM coach_attendance a
         LEFT JOIN coach_sessions s
               ON s.club_id = a.club_id AND s.id = a.session_id
         LEFT JOIN squad_players p
               ON p.club_id = a.club_id AND p.id = a.player_id
         LEFT JOIN academy_players ap
               ON ap.club_id = a.club_id AND ap.id = a.player_id
         WHERE ${where}
         ORDER BY a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_attendance a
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
    attendanceId: string,
    fields: {
      note?: string | null;
      status?: string;
    },
  ): Promise<AttendanceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, attendanceId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.note !== undefined) {
      push("note", fields.note);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, attendanceId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AttendanceRow>(
      `UPDATE coach_attendance
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
