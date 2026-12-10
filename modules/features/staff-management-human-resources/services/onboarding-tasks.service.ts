import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OnboardingTasksRepository,
  toOnboardingTasks,
} from "../repositories/onboarding-tasks.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  onboardingTasksNotFound,
  onboardingTasksInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createOnboardingTasksEvent, onboardingTasksEventNames } from "../events/index.ts";
import {
  ONBOARDING_TASKS_STATUSES,
  ONBOARDING_TASKS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface OnboardingTasksListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateOnboardingTasksInput {
  staffId: string;
  title: string;
  dueOn?: string;
}

export interface UpdateOnboardingTasksInput {
  staffId?: string;
  title?: string;
  dueOn?: string;
  status?: string;
}


export class OnboardingTasksService {
  private readonly repo: OnboardingTasksRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new OnboardingTasksRepository(db);
  }

  async list(clubId: string, query: OnboardingTasksListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ONBOARDING_TASKS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown onboarding-tasks status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toOnboardingTasks), total, page, limit);
  }

  async get(clubId: string, onboarding_tasksId: string) {
    const row = await this.repo.findById(clubId, onboarding_tasksId);
    if (!row) {
      throw onboardingTasksNotFound(onboarding_tasksId);
    }
    return toOnboardingTasks(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOnboardingTasksInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new OnboardingTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        title: input.title,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createOnboardingTasksEvent(
          "created",
          toOnboardingTasks(row),
          domainEventMeta(clubId, actorId, "onboarding_tasks", row.id, correlationId),
        ),
      );
      return row;
    });

    return toOnboardingTasks(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    onboarding_tasksId: string,
    fields: UpdateOnboardingTasksInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, onboarding_tasksId);
    if (!existing) {
      throw onboardingTasksNotFound(onboarding_tasksId);
    }

    if (fields.status !== undefined) {
      if (!ONBOARDING_TASKS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown onboarding-tasks status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ONBOARDING_TASKS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw onboardingTasksInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OnboardingTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, onboarding_tasksId, {
        staffId: fields.staffId,
        title: fields.title,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw onboardingTasksNotFound(onboarding_tasksId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "onboarding_tasks",
        onboarding_tasksId,
        correlationId,
      );
      const mapped = toOnboardingTasks(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createOnboardingTasksEvent(
            fields.status as keyof typeof onboardingTasksEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createOnboardingTasksEvent(
          "updated",
          { onboarding_tasksId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toOnboardingTasks(updated);
  }

}

export async function getOnboardingTasksService(): Promise<OnboardingTasksService> {
  return new OnboardingTasksService(await getDatabaseClient());
}
