import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchweekTaskRepository,
  toMatchweekTask,
} from "../repositories/matchweek-task.repository.ts";
import { MatchweekRepository } from "../repositories/matchweek.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchweekNotFound,
  matchweekTaskNotFound,
  matchweekTaskInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchweekTaskEvent } from "../events/index.ts";
import {
  MATCHWEEK_TASK_STATUSES,
  MATCHWEEK_TASK_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchweekTaskListQuery {
  status?: string;
  matchweekId?: string;
  dueBefore?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchweekTaskInput {
  matchweekId: string;
  title: string;
  departmentId?: string;
  dueAt?: string;
}

export interface UpdateMatchweekTaskInput {
  title?: string;
  departmentId?: string;
  dueAt?: string;
  status?: string;
}

export class MatchweekTaskService {
  private readonly tasks: MatchweekTaskRepository;
  private readonly matchweeks: MatchweekRepository;

  constructor(private readonly db: SqlClient) {
    this.tasks = new MatchweekTaskRepository(db);
    this.matchweeks = new MatchweekRepository(db);
  }

  async list(clubId: string, query: MatchweekTaskListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHWEEK_TASK_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown task status: ${query.status}`);
    }

    const { rows, total } = await this.tasks.list(clubId, {
      status: query.status,
      matchweekId: query.matchweekId,
      dueBefore: query.dueBefore,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchweekTask), total, page, limit);
  }

  async get(clubId: string, taskId: string) {
    const row = await this.tasks.findById(clubId, taskId);
    if (!row) {
      throw matchweekTaskNotFound(taskId);
    }
    return toMatchweekTask(row);
  }

  private async assertMatchweek(clubId: string, matchweekId: string) {
    const matchweek = await this.matchweeks.findById(clubId, matchweekId);
    if (!matchweek) {
      throw matchweekNotFound(matchweekId);
    }
    if (matchweek.status === "completed") {
      throw invalidInput(
        `Matchweek ${matchweekId} is completed`,
      );
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchweekTaskInput,
    correlationId?: string,
  ) {
    await this.assertMatchweek(clubId, input.matchweekId);

    const task = await this.tasks.create({
      clubId,
      matchweekId: input.matchweekId,
      title: input.title,
      departmentId: input.departmentId,
      dueAt: input.dueAt,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchweekTaskEvent(
        "created",
        toMatchweekTask(task),
        domainEventMeta(clubId, actorId, "matchweek_task", task.id, correlationId),
      ),
    );

    return toMatchweekTask(task);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    taskId: string,
    fields: UpdateMatchweekTaskInput,
  ) {
    const existing = await this.tasks.findById(clubId, taskId);
    if (!existing) {
      throw matchweekTaskNotFound(taskId);
    }

    if (fields.status !== undefined) {
      if (!MATCHWEEK_TASK_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown task status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(MATCHWEEK_TASK_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw matchweekTaskInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.tasks.update(clubId, taskId, {
      title: fields.title,
      departmentId: fields.departmentId,
      dueAt: fields.dueAt,
      status: fields.status,
    });
    if (!updated) {
      throw matchweekTaskNotFound(taskId);
    }

    const meta = domainEventMeta(clubId, actorId, "matchweek_task", taskId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status && fields.status !== existing.status) {
      await outbox.append(
        createMatchweekTaskEvent(
          "statusChanged",
          {
            taskId,
            matchweekId: existing.matchweek_id,
            from: existing.status,
            to: fields.status,
          },
          meta,
        ),
      );
    } else {
      await outbox.append(
        createMatchweekTaskEvent(
          "updated",
          { taskId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toMatchweekTask(updated);
  }
}

export async function getMatchweekTaskService(): Promise<MatchweekTaskService> {
  return new MatchweekTaskService(await getDatabaseClient());
}
