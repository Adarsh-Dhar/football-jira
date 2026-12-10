import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DeadlinesRepository,
  toDeadlines,
} from "../repositories/deadlines.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  deadlinesNotFound,
  deadlinesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDeadlinesEvent, deadlinesEventNames } from "../events/index.ts";
import {
  DEADLINES_STATUSES,
  DEADLINES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DeadlinesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDeadlinesInput {
  title: string;
  dueOn: string;
}

export interface UpdateDeadlinesInput {
  title?: string;
  dueOn?: string;
  status?: string;
}


export class DeadlinesService {
  private readonly repo: DeadlinesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DeadlinesRepository(db);
  }

  async list(clubId: string, query: DeadlinesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DEADLINES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown deadlines status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDeadlines), total, page, limit);
  }

  async get(clubId: string, deadlinesId: string) {
    const row = await this.repo.findById(clubId, deadlinesId);
    if (!row) {
      throw deadlinesNotFound(deadlinesId);
    }
    return toDeadlines(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDeadlinesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DeadlinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createDeadlinesEvent(
          "created",
          toDeadlines(row),
          domainEventMeta(clubId, actorId, "deadlines", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDeadlines(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    deadlinesId: string,
    fields: UpdateDeadlinesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, deadlinesId);
    if (!existing) {
      throw deadlinesNotFound(deadlinesId);
    }

    if (fields.status !== undefined) {
      if (!DEADLINES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown deadlines status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DEADLINES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw deadlinesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DeadlinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, deadlinesId, {
        title: fields.title,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw deadlinesNotFound(deadlinesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "deadlines",
        deadlinesId,
        correlationId,
      );
      const mapped = toDeadlines(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDeadlinesEvent(
            fields.status as keyof typeof deadlinesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDeadlinesEvent(
          "updated",
          { deadlinesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDeadlines(updated);
  }

}

export async function getDeadlinesService(): Promise<DeadlinesService> {
  return new DeadlinesService(await getDatabaseClient());
}
