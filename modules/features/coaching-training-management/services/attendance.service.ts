import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AttendanceRepository,
  toAttendance,
} from "../repositories/attendance.repository.ts";
import { SessionRepository } from "../repositories/session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  attendanceNotFound,
  attendanceSessionNotFound,
  attendanceDuplicate,
  attendanceSessionCancelled,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAttendanceEvent } from "../events/index.ts";
import {
  ATTENDANCE_STATUSES,
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface AttendanceListQuery {
  status?: string;
  sessionId?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAttendanceInput {
  sessionId: string;
  playerId: string;
  note?: string;
  status?: string;
}

export interface UpdateAttendanceInput {
  note?: string | null;
  status?: string;
}

export class AttendanceService {
  private readonly attendance: AttendanceRepository;
  private readonly sessions: SessionRepository;

  constructor(private readonly db: SqlClient) {
    this.attendance = new AttendanceRepository(db);
    this.sessions = new SessionRepository(db);
  }

  async list(clubId: string, query: AttendanceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ATTENDANCE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown attendance status: ${query.status}`);
    }

    const { rows, total } = await this.attendance.list(clubId, {
      status: query.status,
      sessionId: query.sessionId,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAttendance), total, page, limit);
  }

  async get(clubId: string, attendanceId: string) {
    const row = await this.attendance.findById(clubId, attendanceId);
    if (!row) {
      throw attendanceNotFound(attendanceId);
    }
    return toAttendance(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAttendanceInput,
    correlationId?: string,
  ) {
    const session = await this.sessions.findById(clubId, input.sessionId);
    if (!session) {
      throw attendanceSessionNotFound(input.sessionId);
    }
    if (session.status === "cancelled") {
      throw attendanceSessionCancelled({
        sessionId: input.sessionId,
      });
    }

    if (input.status && !ATTENDANCE_STATUSES.includes(input.status as never)) {
      throw invalidInput(`Unknown attendance status: ${input.status}`);
    }

    const duplicate = await this.attendance.findBySessionAndPlayer(
      clubId,
      input.sessionId,
      input.playerId,
    );
    if (duplicate) {
      throw attendanceDuplicate({
        sessionId: input.sessionId,
        playerId: input.playerId,
      });
    }

    const record = await this.attendance.create({
      clubId,
      sessionId: input.sessionId,
      playerId: input.playerId,
      note: input.note,
      status: input.status,
    });

    await new EventOutboxWriter(this.db).append(
      createAttendanceEvent(
        "recorded",
        toAttendance(record),
        domainEventMeta(clubId, actorId, "attendance", record.id, correlationId),
      ),
    );

    return toAttendance(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    attendanceId: string,
    fields: UpdateAttendanceInput,
  ) {
    const existing = await this.attendance.findById(clubId, attendanceId);
    if (!existing) {
      throw attendanceNotFound(attendanceId);
    }

    if (fields.status && !ATTENDANCE_STATUSES.includes(fields.status as never)) {
      throw invalidInput(`Unknown attendance status: ${fields.status}`);
    }

    const statusChanged =
      fields.status !== undefined && fields.status !== existing.status;

    const updated = await this.attendance.update(clubId, attendanceId, {
      note: fields.note,
      status: fields.status,
    });
    if (!updated) {
      throw attendanceNotFound(attendanceId);
    }

    const meta = domainEventMeta(clubId, actorId, "attendance", attendanceId);
    const outbox = new EventOutboxWriter(this.db);

    if (statusChanged) {
      await outbox.append(
        createAttendanceEvent(
          "statusChanged",
          {
            attendanceId,
            sessionId: existing.session_id,
            playerId: existing.player_id,
            from: existing.status,
            to: fields.status,
          },
          meta,
        ),
      );
    } else {
      await outbox.append(
        createAttendanceEvent(
          "updated",
          { attendanceId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toAttendance(updated);
  }
}

export async function getAttendanceService(): Promise<AttendanceService> {
  return new AttendanceService(await getDatabaseClient());
}
