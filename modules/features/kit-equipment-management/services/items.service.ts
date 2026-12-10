import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ItemsRepository,
  toItems,
} from "../repositories/items.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  itemsNotFound,
  itemsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createItemsEvent, itemsEventNames } from "../events/index.ts";
import {
  ITEMS_STATUSES,
  ITEMS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ItemsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateItemsInput {
  name: string;
  category: string;
  sku?: string;
  size?: string;
}

export interface UpdateItemsInput {
  name?: string;
  category?: string;
  sku?: string;
  size?: string;
  status?: string;
}


export class ItemsService {
  private readonly repo: ItemsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ItemsRepository(db);
  }

  async list(clubId: string, query: ItemsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ITEMS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown items status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toItems), total, page, limit);
  }

  async get(clubId: string, itemsId: string) {
    const row = await this.repo.findById(clubId, itemsId);
    if (!row) {
      throw itemsNotFound(itemsId);
    }
    return toItems(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateItemsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        category: input.category,
        sku: input.sku,
        size: input.size,
      });

      await outbox.append(
        createItemsEvent(
          "created",
          toItems(row),
          domainEventMeta(clubId, actorId, "items", row.id, correlationId),
        ),
      );
      return row;
    });

    return toItems(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    itemsId: string,
    fields: UpdateItemsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, itemsId);
    if (!existing) {
      throw itemsNotFound(itemsId);
    }

    if (fields.status !== undefined) {
      if (!ITEMS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown items status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ITEMS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw itemsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, itemsId, {
        name: fields.name,
        category: fields.category,
        sku: fields.sku,
        size: fields.size,
        status: fields.status,
      });
      if (!row) {
        throw itemsNotFound(itemsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "items",
        itemsId,
        correlationId,
      );
      const mapped = toItems(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createItemsEvent(
            fields.status as keyof typeof itemsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createItemsEvent(
          "updated",
          { itemsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toItems(updated);
  }

}

export async function getItemsService(): Promise<ItemsService> {
  return new ItemsService(await getDatabaseClient());
}
