import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ShortlistsRepository,
  toShortlists,
} from "../repositories/shortlists.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  shortlistsNotFound,
  shortlistsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createShortlistsEvent, shortlistsEventNames } from "../events/index.ts";
import {
  SHORTLISTS_STATUSES,
  SHORTLISTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ShortlistsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateShortlistsInput {
  title: string;
  position?: string;
  requirements?: string;
}

export interface UpdateShortlistsInput {
  title?: string;
  position?: string;
  requirements?: string;
  status?: string;
}


export class ShortlistsService {
  private readonly repo: ShortlistsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ShortlistsRepository(db);
  }

  async list(clubId: string, query: ShortlistsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SHORTLISTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown shortlists status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toShortlists), total, page, limit);
  }

  async get(clubId: string, shortlistsId: string) {
    const row = await this.repo.findById(clubId, shortlistsId);
    if (!row) {
      throw shortlistsNotFound(shortlistsId);
    }
    return toShortlists(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateShortlistsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ShortlistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        position: input.position,
        requirements: input.requirements,
      });

      await outbox.append(
        createShortlistsEvent(
          "created",
          toShortlists(row),
          domainEventMeta(clubId, actorId, "shortlists", row.id, correlationId),
        ),
      );
      return row;
    });

    return toShortlists(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    shortlistsId: string,
    fields: UpdateShortlistsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, shortlistsId);
    if (!existing) {
      throw shortlistsNotFound(shortlistsId);
    }

    if (fields.status !== undefined) {
      if (!SHORTLISTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown shortlists status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SHORTLISTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw shortlistsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ShortlistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, shortlistsId, {
        title: fields.title,
        position: fields.position,
        requirements: fields.requirements,
        status: fields.status,
      });
      if (!row) {
        throw shortlistsNotFound(shortlistsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "shortlists",
        shortlistsId,
        correlationId,
      );
      const mapped = toShortlists(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createShortlistsEvent(
            fields.status as keyof typeof shortlistsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createShortlistsEvent(
          "updated",
          { shortlistsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toShortlists(updated);
  }

}

export async function getShortlistsService(): Promise<ShortlistsService> {
  return new ShortlistsService(await getDatabaseClient());
}
