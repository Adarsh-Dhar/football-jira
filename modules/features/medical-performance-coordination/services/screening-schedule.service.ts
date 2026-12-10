import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ScreeningScheduleRepository,
  toScreeningSchedule,
} from "../repositories/screening-schedule.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  screeningScheduleNotFound,
  screeningScheduleInvalidTransition,
  invalidInput,
} from "../errors/index.ts";
import { createScreeningScheduleEvent } from "../events/index.ts";
import {
  SCREENING_SCHEDULE_STATUSES,
  SCREENING_SCHEDULE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ScreeningScheduleListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateScreeningScheduleInput {
  title: string;
  scheduledOn: string;
  audience?: string;
}

export interface UpdateScreeningScheduleInput {
  title?: string;
  scheduledOn?: string;
  audience?: string;
  status?: string;
}

export class ScreeningScheduleService {
  private readonly schedules: ScreeningScheduleRepository;

  constructor(private readonly db: SqlClient) {
    this.schedules = new ScreeningScheduleRepository(db);
  }

  async list(clubId: string, query: ScreeningScheduleListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !SCREENING_SCHEDULE_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown screening status: ${query.status}`);
    }

    const { rows, total } = await this.schedules.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toScreeningSchedule), total, page, limit);
  }

  async get(clubId: string, scheduleId: string) {
    const row = await this.schedules.findById(clubId, scheduleId);
    if (!row) {
      throw screeningScheduleNotFound(scheduleId);
    }
    return toScreeningSchedule(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScreeningScheduleInput,
    correlationId?: string,
  ) {
    const schedule = await withTransaction(this.db, async (tx) => {
      const repo = new ScreeningScheduleRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        scheduledOn: input.scheduledOn,
        audience: input.audience,
      });

      await outbox.append(
        createScreeningScheduleEvent(
          "planned",
          toScreeningSchedule(row),
          domainEventMeta(
            clubId,
            actorId,
            "screening_schedule",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toScreeningSchedule(schedule);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    scheduleId: string,
    fields: UpdateScreeningScheduleInput,
    correlationId?: string,
  ) {
    const existing = await this.schedules.findById(clubId, scheduleId);
    if (!existing) {
      throw screeningScheduleNotFound(scheduleId);
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!SCREENING_SCHEDULE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown screening status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SCREENING_SCHEDULE_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw screeningScheduleInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScreeningScheduleRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scheduleId, {
        title: fields.title,
        scheduledOn: fields.scheduledOn,
        audience: fields.audience,
        status: fields.status,
      });
      if (!row) {
        throw screeningScheduleNotFound(scheduleId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "screening_schedule",
        scheduleId,
        correlationId,
      );
      const mapped = toScreeningSchedule(row);

      if (fields.status && fields.status !== existing.status) {
        const key =
          fields.status === "completed" || fields.status === "cancelled"
            ? fields.status
            : "updated";
        await outbox.append(
          createScreeningScheduleEvent(key as never, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createScreeningScheduleEvent(
            "updated",
            { schedule: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toScreeningSchedule(updated);
  }
}

export async function getScreeningScheduleService(): Promise<ScreeningScheduleService> {
  return new ScreeningScheduleService(await getDatabaseClient());
}
