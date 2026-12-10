import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OffboardingTasksRepository,
  toOffboardingTasks,
} from "../repositories/offboarding-tasks.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  offboardingTasksNotFound,
  offboardingTasksInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createOffboardingTasksEvent, offboardingTasksEventNames } from "../events/index.ts";
import {
  OFFBOARDING_TASKS_STATUSES,
  OFFBOARDING_TASKS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface OffboardingTasksListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateOffboardingTasksInput {
  staffId: string;
  title: string;
  dueOn?: string;
}

export interface UpdateOffboardingTasksInput {
  staffId?: string;
  title?: string;
  dueOn?: string;
  status?: string;
}


export class OffboardingTasksService {
  private readonly repo: OffboardingTasksRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new OffboardingTasksRepository(db);
  }

  async list(clubId: string, query: OffboardingTasksListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !OFFBOARDING_TASKS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown offboarding-tasks status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toOffboardingTasks), total, page, limit);
  }

  async get(clubId: string, offboarding_tasksId: string) {
    const row = await this.repo.findById(clubId, offboarding_tasksId);
    if (!row) {
      throw offboardingTasksNotFound(offboarding_tasksId);
    }
    return toOffboardingTasks(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOffboardingTasksInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new OffboardingTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        title: input.title,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createOffboardingTasksEvent(
          "created",
          toOffboardingTasks(row),
          domainEventMeta(clubId, actorId, "offboarding_tasks", row.id, correlationId),
        ),
      );
      return row;
    });

    return toOffboardingTasks(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    offboarding_tasksId: string,
    fields: UpdateOffboardingTasksInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, offboarding_tasksId);
    if (!existing) {
      throw offboardingTasksNotFound(offboarding_tasksId);
    }

    if (fields.status !== undefined) {
      if (!OFFBOARDING_TASKS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown offboarding-tasks status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          OFFBOARDING_TASKS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw offboardingTasksInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OffboardingTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, offboarding_tasksId, {
        staffId: fields.staffId,
        title: fields.title,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw offboardingTasksNotFound(offboarding_tasksId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "offboarding_tasks",
        offboarding_tasksId,
        correlationId,
      );
      const mapped = toOffboardingTasks(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createOffboardingTasksEvent(
            fields.status as keyof typeof offboardingTasksEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createOffboardingTasksEvent(
          "updated",
          { offboarding_tasksId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toOffboardingTasks(updated);
  }

}

export async function getOffboardingTasksService(): Promise<OffboardingTasksService> {
  return new OffboardingTasksService(await getDatabaseClient());
}
