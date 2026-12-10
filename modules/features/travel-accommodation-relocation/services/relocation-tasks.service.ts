import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RelocationTasksRepository,
  toRelocationTasks,
} from "../repositories/relocation-tasks.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  relocationTasksNotFound,
  relocationTasksInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRelocationTasksEvent, relocationTasksEventNames } from "../events/index.ts";
import {
  RELOCATION_TASKS_STATUSES,
  RELOCATION_TASKS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RelocationTasksListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRelocationTasksInput {
  caseId: string;
  title: string;
  dueOn?: string;
}

export interface UpdateRelocationTasksInput {
  caseId?: string;
  title?: string;
  dueOn?: string;
  status?: string;
}


export class RelocationTasksService {
  private readonly repo: RelocationTasksRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RelocationTasksRepository(db);
  }

  async list(clubId: string, query: RelocationTasksListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RELOCATION_TASKS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown relocation-tasks status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRelocationTasks), total, page, limit);
  }

  async get(clubId: string, relocation_tasksId: string) {
    const row = await this.repo.findById(clubId, relocation_tasksId);
    if (!row) {
      throw relocationTasksNotFound(relocation_tasksId);
    }
    return toRelocationTasks(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRelocationTasksInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        caseId: input.caseId,
        title: input.title,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createRelocationTasksEvent(
          "created",
          toRelocationTasks(row),
          domainEventMeta(clubId, actorId, "relocation_tasks", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRelocationTasks(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    relocation_tasksId: string,
    fields: UpdateRelocationTasksInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, relocation_tasksId);
    if (!existing) {
      throw relocationTasksNotFound(relocation_tasksId);
    }

    if (fields.status !== undefined) {
      if (!RELOCATION_TASKS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown relocation-tasks status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RELOCATION_TASKS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw relocationTasksInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationTasksRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, relocation_tasksId, {
        caseId: fields.caseId,
        title: fields.title,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw relocationTasksNotFound(relocation_tasksId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "relocation_tasks",
        relocation_tasksId,
        correlationId,
      );
      const mapped = toRelocationTasks(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRelocationTasksEvent(
            fields.status as keyof typeof relocationTasksEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRelocationTasksEvent(
          "updated",
          { relocation_tasksId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRelocationTasks(updated);
  }

}

export async function getRelocationTasksService(): Promise<RelocationTasksService> {
  return new RelocationTasksService(await getDatabaseClient());
}
