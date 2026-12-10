import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContentItemsRepository,
  toContentItems,
} from "../repositories/content-items.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contentItemsNotFound,
  contentItemsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContentItemsEvent, contentItemsEventNames } from "../events/index.ts";
import {
  CONTENT_ITEMS_STATUSES,
  CONTENT_ITEMS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ContentItemsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateContentItemsInput {
  title: string;
  contentType?: string;
  fixtureId?: string;
  body?: string;
  publishAt?: string;
}

export interface UpdateContentItemsInput {
  title?: string;
  contentType?: string;
  fixtureId?: string;
  body?: string;
  publishAt?: string;
  status?: string;
}


export class ContentItemsService {
  private readonly repo: ContentItemsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ContentItemsRepository(db);
  }

  async list(clubId: string, query: ContentItemsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTENT_ITEMS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown content-items status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContentItems), total, page, limit);
  }

  async get(clubId: string, content_itemsId: string) {
    const row = await this.repo.findById(clubId, content_itemsId);
    if (!row) {
      throw contentItemsNotFound(content_itemsId);
    }
    return toContentItems(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContentItemsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ContentItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        contentType: input.contentType,
        fixtureId: input.fixtureId,
        body: input.body,
        publishAt: input.publishAt,
      });

      await outbox.append(
        createContentItemsEvent(
          "created",
          toContentItems(row),
          domainEventMeta(clubId, actorId, "content_items", row.id, correlationId),
        ),
      );
      return row;
    });

    return toContentItems(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    content_itemsId: string,
    fields: UpdateContentItemsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, content_itemsId);
    if (!existing) {
      throw contentItemsNotFound(content_itemsId);
    }

    if (fields.status !== undefined) {
      if (!CONTENT_ITEMS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown content-items status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTENT_ITEMS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contentItemsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContentItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, content_itemsId, {
        title: fields.title,
        contentType: fields.contentType,
        fixtureId: fields.fixtureId,
        body: fields.body,
        publishAt: fields.publishAt,
        status: fields.status,
      });
      if (!row) {
        throw contentItemsNotFound(content_itemsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "content_items",
        content_itemsId,
        correlationId,
      );
      const mapped = toContentItems(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createContentItemsEvent(
            fields.status as keyof typeof contentItemsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createContentItemsEvent(
          "updated",
          { content_itemsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContentItems(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    content_itemsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      content_itemsId,
      "approved",
      correlationId,
    );
  }
  /** publish -> published */
  async publish(
    clubId: string,
    actorId: string | undefined,
    content_itemsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      content_itemsId,
      "published",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    content_itemsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, content_itemsId);
    if (!existing) {
      throw contentItemsNotFound(content_itemsId);
    }
    if (
      !isValidTransition(
        CONTENT_ITEMS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw contentItemsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContentItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, content_itemsId, {
        status: targetStatus,
      });
      if (!row) {
        throw contentItemsNotFound(content_itemsId);
      }

      await outbox.append(
        createContentItemsEvent(
          targetStatus as keyof typeof contentItemsEventNames,
          toContentItems(row),
          domainEventMeta(
            clubId,
            actorId,
            "content_items",
            content_itemsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toContentItems(updated);
  }

}

export async function getContentItemsService(): Promise<ContentItemsService> {
  return new ContentItemsService(await getDatabaseClient());
}
