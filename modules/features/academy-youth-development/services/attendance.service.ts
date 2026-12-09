import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  attendanceRegisterMissing,
  duplicateAttendance,
  invalidAttendanceStatus,
  playerNotFound,
  trainingSessionCancelled,
  trainingSessionNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createAttendanceEvent } from "../events/index.ts";
import {
  AttendanceRepository,
  toAttendanceRecord,
} from "../repositories/attendance.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import { TrainingSessionRepository } from "../repositories/training-session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { calculateAttendanceSummary } from "../utils/academy/attendance.utils.ts";

const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "excused",
] as const;

export interface AttendanceListQuery {
  sessionId?: string;
  teamId?: string;
  playerId?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface RecordAttendanceInput {
  sessionId?: string;
  records: {
    playerId: string;
    status: string;
    reason?: string;
    notes?: string;
  }[];
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "attendance",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class AttendanceService {
  private readonly attendance: AttendanceRepository;
  private readonly sessions: TrainingSessionRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.attendance = new AttendanceRepository(db);
    this.sessions = new TrainingSessionRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: AttendanceListQuery) {
    const { rows, total } = await this.attendance.list(clubId, {
      sessionId: query.sessionId,
      teamId: query.teamId,
      playerId: query.playerId,
      status: query.status,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toAttendanceRecord),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async record(
    clubId: string,
    actorId: string | undefined,
    input: RecordAttendanceInput,
    correlationId?: string,
  ) {
    if (!actorId) {
      throw new HttpError(400, "Recorder identity is required", {
        code: "validation_error",
      });
    }

    for (const record of input.records) {
      if (
        !ATTENDANCE_STATUSES.includes(
          record.status as (typeof ATTENDANCE_STATUSES)[number],
        )
      ) {
        throw invalidAttendanceStatus(record.status);
      }
    }

    // Resolve the session: explicit id, or the team's most
    // recent non-cancelled session when the caller omits it.
    let sessionId = input.sessionId;
    if (!sessionId) {
      const latest = await this.db.query<{ id: string }>(
        `SELECT id FROM training_sessions
         WHERE club_id = $1 AND status <> 'cancelled'
         ORDER BY starts_at DESC
         LIMIT 1`,
        [clubId],
      );
      sessionId = latest.rows[0]?.id;
      if (!sessionId) {
        throw attendanceRegisterMissing("(none scheduled)");
      }
    }

    const session = await this.sessions.findById(clubId, sessionId);
    if (!session) {
      throw trainingSessionNotFound(sessionId);
    }
    if (session.status === "cancelled") {
      throw trainingSessionCancelled(sessionId);
    }

    const recorded = await withTransaction(this.db, async (tx) => {
      const repo = new AttendanceRepository(tx);
      const sessionRepo = new TrainingSessionRepository(tx);
      const playerRepo = new PlayerRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const rows = [];
      for (const record of input.records) {
        const player = await playerRepo.findById(
          clubId,
          record.playerId,
        );
        if (!player) {
          throw playerNotFound(record.playerId);
        }

        // Ensure the player is on the session roster.
        await sessionRepo.addParticipants({
          clubId,
          sessionId,
          playerIds: [record.playerId],
          invitedBy: actorId,
        });

        const existing = await repo.findRecordBySessionPlayer(
          clubId,
          sessionId,
          record.playerId,
        );
        if (existing) {
          throw duplicateAttendance({
            sessionId,
            playerId: record.playerId,
            attendanceId: existing.id,
          });
        }

        const row = await repo.upsertRecord({
          clubId,
          sessionId,
          playerId: record.playerId,
          status: record.status,
          reason: record.reason,
          notes: record.notes,
          recordedBy: actorId,
        });
        rows.push(row);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        sessionId,
        correlationId,
      );
      await outbox.append(
        createAttendanceEvent(
          "recorded",
          {
            sessionId,
            count: rows.length,
            records: rows.map((r) => ({
              attendanceId: r.id,
              playerId: r.player_id,
              status: r.status,
            })),
          },
          meta,
        ),
      );

      const absentees = rows.filter((r) => r.status === "absent");
      for (const absentee of absentees) {
        await outbox.append(
          createAttendanceEvent(
            "playerAbsent",
            {
              sessionId,
              playerId: absentee.player_id,
              reason: absentee.reason ?? undefined,
            },
            domainEventMeta(
              clubId,
              actorId,
              absentee.id,
              correlationId,
            ),
          ),
        );
      }

      return rows;
    });

    return recorded.map(toAttendanceRecord);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    attendanceId: string,
    fields: {
      status?: string;
      reason?: string;
      notes?: string;
    },
  ) {
    const existing = await this.attendance.findRecord(
      clubId,
      attendanceId,
    );
    if (!existing) {
      throw new HttpError(404, "Attendance record not found", {
        code: "not_found",
      });
    }

    if (
      fields.status &&
      !ATTENDANCE_STATUSES.includes(
        fields.status as (typeof ATTENDANCE_STATUSES)[number],
      )
    ) {
      throw invalidAttendanceStatus(fields.status);
    }

    const updated = await this.attendance.updateRecord(
      clubId,
      attendanceId,
      fields,
    );
    if (!updated) {
      throw new HttpError(404, "Attendance record not found", {
        code: "not_found",
      });
    }

    await new EventOutboxWriter(this.db).append(
      createAttendanceEvent(
        "updated",
        {
          attendanceId,
          sessionId: updated.session_id,
          playerId: updated.player_id,
          status: updated.status,
        },
        domainEventMeta(clubId, actorId, attendanceId),
      ),
    );

    return toAttendanceRecord(updated);
  }

  async getPlayerHistory(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const rows = await this.attendance.getPlayerHistory(
      clubId,
      playerId,
    );

    const summary = calculateAttendanceSummary(
      rows.map((row) => ({
        playerId: row.player_id,
        status: row.status as
          | "present"
          | "absent"
          | "late"
          | "excused",
      })),
    );

    return {
      summary,
      records: rows.map(toAttendanceRecord),
    };
  }

  async getTeamSummary(clubId: string, teamId: string) {
    const rows = await this.attendance.getTeamSummaryRows(
      clubId,
      teamId,
    );

    return rows.map((row) => {
      const sessionCount = Number(row.session_count);
      const present = Number(row.present_count);
      const late = Number(row.late_count);
      const absent = Number(row.absent_count);
      const excused = Number(row.excused_count);
      const eligible = sessionCount - excused;
      const attended = present + late;

      return {
        playerId: row.player_id,
        firstName: row.first_name,
        lastName: row.last_name,
        sessions: sessionCount,
        present,
        late,
        absent,
        excused,
        attendancePercentage:
          eligible <= 0
            ? 0
            : Math.round((attended / eligible) * 1000) / 10,
      };
    });
  }

  async getReport(
    clubId: string,
    query: {
      teamId?: string;
      from?: string;
      to?: string;
    },
  ) {
    const rows = await this.attendance.getReportRows(clubId, query);

    const counts: Record<string, number> = {};
    let total = 0;
    for (const row of rows) {
      counts[row.status] = Number(row.count);
      total += Number(row.count);
    }

    const present = counts.present ?? 0;
    const late = counts.late ?? 0;
    const absent = counts.absent ?? 0;
    const excused = counts.excused ?? 0;
    const eligible = total - excused;

    return {
      totalRecords: total,
      byStatus: counts,
      attended: present + late,
      attendancePercentage:
        eligible <= 0
          ? 0
          : Math.round(((present + late) / eligible) * 1000) / 10,
    };
  }
}

export async function getAttendanceService(): Promise<AttendanceService> {
  return new AttendanceService(await getDatabaseClient());
}
