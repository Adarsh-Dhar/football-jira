import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MessageThreadsRepository,
  toMessageThreads,
} from "../repositories/message-threads.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  messageThreadsNotFound,
  messageThreadsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMessageThreadsEvent, messageThreadsEventNames } from "../events/index.ts";
import {
  MESSAGE_THREADS_STATUSES,
  MESSAGE_THREADS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MessageThreadsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMessageThreadsInput {
  title: string;
  departmentId?: string;
  createdById?: string;
}

export interface UpdateMessageThreadsInput {
  title?: string;
  departmentId?: string;
  createdById?: string;
  status?: string;
}


export class MessageThreadsService {
  private readonly repo: MessageThreadsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MessageThreadsRepository(db);
  }

  async list(clubId: string, query: MessageThreadsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MESSAGE_THREADS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown message-threads status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMessageThreads), total, page, limit);
  }

  async get(clubId: string, message_threadsId: string) {
    const row = await this.repo.findById(clubId, message_threadsId);
    if (!row) {
      throw messageThreadsNotFound(message_threadsId);
    }
    return toMessageThreads(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMessageThreadsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MessageThreadsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        departmentId: input.departmentId,
        createdById: input.createdById,
      });

      await outbox.append(
        createMessageThreadsEvent(
          "created",
          toMessageThreads(row),
          domainEventMeta(clubId, actorId, "message_threads", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMessageThreads(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    message_threadsId: string,
    fields: UpdateMessageThreadsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, message_threadsId);
    if (!existing) {
      throw messageThreadsNotFound(message_threadsId);
    }

    if (fields.status !== undefined) {
      if (!MESSAGE_THREADS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown message-threads status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MESSAGE_THREADS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw messageThreadsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MessageThreadsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, message_threadsId, {
        title: fields.title,
        departmentId: fields.departmentId,
        createdById: fields.createdById,
        status: fields.status,
      });
      if (!row) {
        throw messageThreadsNotFound(message_threadsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "message_threads",
        message_threadsId,
        correlationId,
      );
      const mapped = toMessageThreads(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMessageThreadsEvent(
            fields.status as keyof typeof messageThreadsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMessageThreadsEvent(
          "updated",
          { message_threadsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMessageThreads(updated);
  }

}

export async function getMessageThreadsService(): Promise<MessageThreadsService> {
  return new MessageThreadsService(await getDatabaseClient());
}
