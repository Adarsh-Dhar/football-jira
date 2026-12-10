import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CleaningSchedulesRepository,
  toCleaningSchedules,
} from "../repositories/cleaning-schedules.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  cleaningSchedulesNotFound,
  cleaningSchedulesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCleaningSchedulesEvent, cleaningSchedulesEventNames } from "../events/index.ts";
import {
  CLEANING_SCHEDULES_STATUSES,
  CLEANING_SCHEDULES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CleaningSchedulesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCleaningSchedulesInput {
  facilityId: string;
  task: string;
  scheduledFor?: string;
}

export interface UpdateCleaningSchedulesInput {
  facilityId?: string;
  task?: string;
  scheduledFor?: string;
  status?: string;
}


export class CleaningSchedulesService {
  private readonly repo: CleaningSchedulesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CleaningSchedulesRepository(db);
  }

  async list(clubId: string, query: CleaningSchedulesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CLEANING_SCHEDULES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown cleaning-schedules status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCleaningSchedules), total, page, limit);
  }

  async get(clubId: string, cleaning_schedulesId: string) {
    const row = await this.repo.findById(clubId, cleaning_schedulesId);
    if (!row) {
      throw cleaningSchedulesNotFound(cleaning_schedulesId);
    }
    return toCleaningSchedules(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCleaningSchedulesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CleaningSchedulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        facilityId: input.facilityId,
        task: input.task,
        scheduledFor: input.scheduledFor,
      });

      await outbox.append(
        createCleaningSchedulesEvent(
          "created",
          toCleaningSchedules(row),
          domainEventMeta(clubId, actorId, "cleaning_schedules", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCleaningSchedules(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    cleaning_schedulesId: string,
    fields: UpdateCleaningSchedulesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, cleaning_schedulesId);
    if (!existing) {
      throw cleaningSchedulesNotFound(cleaning_schedulesId);
    }

    if (fields.status !== undefined) {
      if (!CLEANING_SCHEDULES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown cleaning-schedules status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CLEANING_SCHEDULES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw cleaningSchedulesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CleaningSchedulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, cleaning_schedulesId, {
        facilityId: fields.facilityId,
        task: fields.task,
        scheduledFor: fields.scheduledFor,
        status: fields.status,
      });
      if (!row) {
        throw cleaningSchedulesNotFound(cleaning_schedulesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "cleaning_schedules",
        cleaning_schedulesId,
        correlationId,
      );
      const mapped = toCleaningSchedules(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCleaningSchedulesEvent(
            fields.status as keyof typeof cleaningSchedulesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCleaningSchedulesEvent(
          "updated",
          { cleaning_schedulesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCleaningSchedules(updated);
  }

}

export async function getCleaningSchedulesService(): Promise<CleaningSchedulesService> {
  return new CleaningSchedulesService(await getDatabaseClient());
}
