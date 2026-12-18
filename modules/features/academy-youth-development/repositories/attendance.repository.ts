import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface AttendanceRecordRow {
  id: string;
  club_id: string;
  session_id: string;
  player_id: string;
  status: string;
  reason: string | null;
  notes: string | null;
  recorded_by: string;
  recorded_at: string | Date;
  updated_at: string | Date;
  player_first_name?: string | null;
  player_last_name?: string | null;
  session_name?: string | null;
}

export interface AttendanceListOptions {
  sessionId?: string;
  teamId?: string;
  playerId?: string;
  status?: string;
  from?: string;
  to?: string;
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

export function toAttendanceRecord(row: AttendanceRecordRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sessionId: row.session_id,
    playerId: row.player_id,
    playerName: row.player_first_name ? `${row.player_first_name} ${row.player_last_name ?? ""}`.trim() : undefined,
    sessionName: row.session_name ?? undefined,
    status: row.status,
    reason: row.reason ?? undefined,
    notes: row.notes ?? undefined,
    recordedBy: row.recorded_by,
    recordedAt: iso(row.recorded_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AttendanceRecord = ReturnType<typeof toAttendanceRecord>;

export class AttendanceRepository {
  constructor(private readonly db: SqlClient) {}

  async upsertRecord(input: {
    clubId: string;
    sessionId: string;
    playerId: string;
    status: string;
    reason?: string;
    notes?: string;
    recordedBy: string;
  }): Promise<AttendanceRecordRow> {
    const result = await this.db.query<AttendanceRecordRow>(
      `INSERT INTO attendance_records
         (club_id, session_id, player_id, status, reason, notes,
          recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (session_id, player_id)
       DO UPDATE SET
         status = EXCLUDED.status,
         reason = EXCLUDED.reason,
         notes = EXCLUDED.notes,
         recorded_by = EXCLUDED.recorded_by,
         updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.sessionId,
        input.playerId,
        input.status,
        input.reason ?? null,
        input.notes ?? null,
        input.recordedBy,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record attendance");
    }
    return row;
  }

  async findRecordBySessionPlayer(
    clubId: string,
    sessionId: string,
    playerId: string,
  ): Promise<AttendanceRecordRow | null> {
    const result = await this.db.query<AttendanceRecordRow>(
      `SELECT * FROM attendance_records
       WHERE club_id = $1 AND session_id = $2 AND player_id = $3`,
      [clubId, sessionId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async findRecord(
    clubId: string,
    attendanceId: string,
  ): Promise<AttendanceRecordRow | null> {
    const result = await this.db.query<AttendanceRecordRow>(
      `SELECT ar.*, ap.first_name AS player_first_name, ap.last_name AS player_last_name, tss.title AS session_name
       FROM attendance_records ar
       LEFT JOIN academy_players ap
             ON ap.club_id = ar.club_id AND ap.id = ar.player_id
       LEFT JOIN training_sessions tss
             ON tss.club_id = ar.club_id AND tss.id = ar.session_id
       WHERE ar.club_id = $1 AND ar.id = $2`,
      [clubId, attendanceId],
    );
    return result.rows[0] ?? null;
  }

  async updateRecord(
    clubId: string,
    attendanceId: string,
    fields: {
      status?: string;
      reason?: string | null;
      notes?: string | null;
    },
  ): Promise<AttendanceRecordRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, attendanceId];

    const columns: Record<string, string> = {
      status: "status",
      reason: "reason",
      notes: "notes",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findRecord(clubId, attendanceId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AttendanceRecordRow>(
      `UPDATE attendance_records
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AttendanceListOptions,
  ): Promise<{ rows: AttendanceRecordRow[]; total: number }> {
    const conditions = ["ar.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.sessionId) {
      add("ar.session_id = ?", options.sessionId);
    }
    if (options.playerId) {
      add("ar.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("ar.status = ?", options.status);
    }
    if (options.from) {
      add("ar.recorded_at >= ?::timestamptz", options.from);
    }
    if (options.to) {
      add("ar.recorded_at <= ?::timestamptz", `${options.to}T23:59:59Z`);
    }
    if (options.teamId) {
      params.push(options.teamId);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM training_sessions ts
           WHERE ts.id = ar.session_id
             AND ts.team_id = $${params.length}
         )`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AttendanceRecordRow>(
        `SELECT ar.*, ap.first_name AS player_first_name, ap.last_name AS player_last_name, tss.title AS session_name
         FROM attendance_records ar
         LEFT JOIN academy_players ap
               ON ap.club_id = ar.club_id AND ap.id = ar.player_id
         LEFT JOIN training_sessions tss
               ON tss.club_id = ar.club_id AND tss.id = ar.session_id
         WHERE ${where}
         ORDER BY ar.recorded_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM attendance_records ar
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async getPlayerHistory(
    clubId: string,
    playerId: string,
    limit = 100,
  ): Promise<AttendanceRecordRow[]> {
    const result = await this.db.query<AttendanceRecordRow>(
      `SELECT * FROM attendance_records
       WHERE club_id = $1 AND player_id = $2
       ORDER BY recorded_at DESC
       LIMIT $3`,
      [clubId, playerId, limit],
    );
    return result.rows;
  }

  async getTeamSummaryRows(
    clubId: string,
    teamId: string,
  ): Promise<
    {
      player_id: string;
      first_name: string;
      last_name: string;
      status: string;
      session_count: string;
      present_count: string;
      late_count: string;
      absent_count: string;
      excused_count: string;
    }[]
  > {
    const result = await this.db.query<{
      player_id: string;
      first_name: string;
      last_name: string;
      status: string;
      session_count: string;
      present_count: string;
      late_count: string;
      absent_count: string;
      excused_count: string;
    }>(
      `SELECT p.id AS player_id, p.first_name, p.last_name,
              COUNT(DISTINCT ts.id)::text AS session_count,
              COUNT(*) FILTER (WHERE ar.status = 'present')::text AS present_count,
              COUNT(*) FILTER (WHERE ar.status = 'late')::text AS late_count,
              COUNT(*) FILTER (WHERE ar.status = 'absent')::text AS absent_count,
              COUNT(*) FILTER (WHERE ar.status = 'excused')::text AS excused_count
       FROM team_players tp
       JOIN academy_players p
         ON p.id = tp.player_id AND p.club_id = tp.club_id
       JOIN training_sessions ts
         ON ts.team_id = tp.team_id AND ts.club_id = tp.club_id
        AND ts.status <> 'cancelled'
       LEFT JOIN attendance_records ar
         ON ar.session_id = ts.id AND ar.player_id = tp.player_id
        AND ar.club_id = tp.club_id
       WHERE tp.club_id = $1 AND tp.team_id = $2
         AND tp.left_at IS NULL
       GROUP BY p.id, p.first_name, p.last_name
       ORDER BY p.last_name, p.first_name`,
      [clubId, teamId],
    );
    return result.rows;
  }

  async getReportRows(
    clubId: string,
    options: { teamId?: string; from?: string; to?: string },
  ): Promise<
    {
      status: string;
      count: string;
    }[]
  > {
    const conditions = ["ar.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.teamId) {
      params.push(options.teamId);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM training_sessions ts
           WHERE ts.id = ar.session_id
             AND ts.team_id = $${params.length}
         )`,
      );
    }
    if (options.from) {
      add("ar.recorded_at >= ?::timestamptz", options.from);
    }
    if (options.to) {
      add("ar.recorded_at <= ?::timestamptz", `${options.to}T23:59:59Z`);
    }

    const result = await this.db.query<{
      status: string;
      count: string;
    }>(
      `SELECT ar.status, COUNT(*)::text AS count
       FROM attendance_records ar
       WHERE ${conditions.join(" AND ")}
       GROUP BY ar.status`,
      params,
    );
    return result.rows;
  }

  async getRepeatedAbsences(
    clubId: string,
    threshold: number,
    sinceDays: number,
  ): Promise<
    {
      player_id: string;
      absent_count: string;
    }[]
  > {
    const result = await this.db.query<{
      player_id: string;
      absent_count: string;
    }>(
      `SELECT player_id, COUNT(*)::text AS absent_count
       FROM attendance_records
       WHERE club_id = $1
         AND status = 'absent'
         AND recorded_at >= now() - ($2 || ' days')::interval
       GROUP BY player_id
       HAVING COUNT(*) >= $3`,
      [clubId, String(sinceDays), threshold],
    );
    return result.rows;
  }
}
