import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OnboardingTaskRepository,
  toOnboardingTask,
} from "../repositories/onboarding-task.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  onboardingTaskNotFound,
  onboardingTaskInvalidStatus,
  onboardingTaskPlayerNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createOnboardingTaskEvent } from "../events/index.ts";
import {
  ONBOARDING_TASK_STATUSES,
  ONBOARDING_TASK_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface OnboardingTaskListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateOnboardingTaskInput {
  playerId: string;
  department: string;
  title: string;
}

export interface UpdateOnboardingTaskInput {
  department?: string;
  title?: string;
  status?: string;
}

export class OnboardingTaskService {
  private readonly tasks: OnboardingTaskRepository;
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.tasks = new OnboardingTaskRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  async list(clubId: string, query: OnboardingTaskListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !ONBOARDING_TASK_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown task status: ${query.status}`);
    }

    const { rows, total } = await this.tasks.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toOnboardingTask),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, taskId: string) {
    const row = await this.tasks.findById(clubId, taskId);
    if (!row) {
      throw onboardingTaskNotFound(taskId);
    }
    return toOnboardingTask(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOnboardingTaskInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw onboardingTaskPlayerNotFound(input.playerId);
    }

    const task = await this.tasks.create({
      clubId,
      playerId: input.playerId,
      department: input.department,
      title: input.title,
    });

    await new EventOutboxWriter(this.db).append(
      createOnboardingTaskEvent(
        "created",
        toOnboardingTask(task),
        domainEventMeta(
          clubId,
          actorId,
          "onboarding_task",
          task.id,
          correlationId,
        ),
      ),
    );

    return toOnboardingTask(task);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    taskId: string,
    fields: UpdateOnboardingTaskInput,
    correlationId?: string,
  ) {
    const existing = await this.tasks.findById(clubId, taskId);
    if (!existing) {
      throw onboardingTaskNotFound(taskId);
    }

    if (fields.status !== undefined) {
      if (
        !ONBOARDING_TASK_STATUSES.includes(fields.status as never)
      ) {
        throw invalidInput(
          `Unknown task status: ${fields.status}`,
        );
      }
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          ONBOARDING_TASK_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw onboardingTaskInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await this.tasks.update(clubId, taskId, {
      department: fields.department,
      title: fields.title,
      status: fields.status,
    });
    if (!updated) {
      throw onboardingTaskNotFound(taskId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "onboarding_task",
      taskId,
      correlationId,
    );
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status && fields.status !== existing.status) {
      await outbox.append(
        createOnboardingTaskEvent(
          "statusChanged",
          {
            taskId,
            from: existing.status,
            to: fields.status,
          },
          meta,
        ),
      );
    } else {
      await outbox.append(
        createOnboardingTaskEvent(
          "updated",
          { taskId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toOnboardingTask(updated);
  }
}

export async function getOnboardingTaskService(): Promise<OnboardingTaskService> {
  return new OnboardingTaskService(await getDatabaseClient());
}
