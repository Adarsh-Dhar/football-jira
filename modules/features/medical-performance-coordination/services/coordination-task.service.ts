import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CoordinationTaskRepository,
  toCoordinationTask,
} from "../repositories/coordination-task.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  coordinationTaskNotFound,
  coordinationTaskInvalidTransition,
  invalidInput,
} from "../errors/index.ts";
import { createCoordinationTaskEvent } from "../events/index.ts";
import {
  COORDINATION_TASK_STATUSES,
  COORDINATION_TASK_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CoordinationTaskListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateCoordinationTaskInput {
  title: string;
  departmentId?: string;
  dueOn?: string;
}

export interface UpdateCoordinationTaskInput {
  title?: string;
  departmentId?: string;
  dueOn?: string;
  status?: string;
}

export class CoordinationTaskService {
  private readonly tasks: CoordinationTaskRepository;

  constructor(private readonly db: SqlClient) {
    this.tasks = new CoordinationTaskRepository(db);
  }

  async list(clubId: string, query: CoordinationTaskListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !COORDINATION_TASK_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown task status: ${query.status}`);
    }

    const { rows, total } = await this.tasks.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCoordinationTask), total, page, limit);
  }

  async get(clubId: string, taskId: string) {
    const row = await this.tasks.findById(clubId, taskId);
    if (!row) {
      throw coordinationTaskNotFound(taskId);
    }
    return toCoordinationTask(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCoordinationTaskInput,
    correlationId?: string,
  ) {
    const task = await withTransaction(this.db, async (tx) => {
      const repo = new CoordinationTaskRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        departmentId: input.departmentId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createCoordinationTaskEvent(
          "created",
          toCoordinationTask(row),
          domainEventMeta(
            clubId,
            actorId,
            "coordination_task",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCoordinationTask(task);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    taskId: string,
    fields: UpdateCoordinationTaskInput,
    correlationId?: string,
  ) {
    const existing = await this.tasks.findById(clubId, taskId);
    if (!existing) {
      throw coordinationTaskNotFound(taskId);
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!COORDINATION_TASK_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown task status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          COORDINATION_TASK_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw coordinationTaskInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CoordinationTaskRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, taskId, {
        title: fields.title,
        departmentId: fields.departmentId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw coordinationTaskNotFound(taskId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "coordination_task",
        taskId,
        correlationId,
      );
      const mapped = toCoordinationTask(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCoordinationTaskEvent("statusChanged", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createCoordinationTaskEvent(
            "updated",
            { task: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toCoordinationTask(updated);
  }
}

export async function getCoordinationTaskService(): Promise<CoordinationTaskService> {
  return new CoordinationTaskService(await getDatabaseClient());
}
