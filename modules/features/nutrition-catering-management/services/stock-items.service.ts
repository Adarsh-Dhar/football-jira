import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StockItemsRepository,
  toStockItems,
} from "../repositories/stock-items.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  stockItemsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createStockItemsEvent, stockItemsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface StockItemsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateStockItemsInput {
  name: string;
  quantity?: number;
  unit?: string;
}

export interface UpdateStockItemsInput {
  name?: string;
  quantity?: number;
  unit?: string;
}


export class StockItemsService {
  private readonly repo: StockItemsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new StockItemsRepository(db);
  }

  async list(clubId: string, query: StockItemsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toStockItems), total, page, limit);
  }

  async get(clubId: string, stock_itemsId: string) {
    const row = await this.repo.findById(clubId, stock_itemsId);
    if (!row) {
      throw stockItemsNotFound(stock_itemsId);
    }
    return toStockItems(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStockItemsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new StockItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        quantity: input.quantity,
        unit: input.unit,
      });

      await outbox.append(
        createStockItemsEvent(
          "created",
          toStockItems(row),
          domainEventMeta(clubId, actorId, "stock_items", row.id, correlationId),
        ),
      );
      return row;
    });

    return toStockItems(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    stock_itemsId: string,
    fields: UpdateStockItemsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, stock_itemsId);
    if (!existing) {
      throw stockItemsNotFound(stock_itemsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StockItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, stock_itemsId, {
        name: fields.name,
        quantity: fields.quantity,
        unit: fields.unit,
      });
      if (!row) {
        throw stockItemsNotFound(stock_itemsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "stock_items",
        stock_itemsId,
        correlationId,
      );
      const mapped = toStockItems(row);



      await outbox.append(
        createStockItemsEvent(
          "updated",
          { stock_itemsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toStockItems(updated);
  }

}

export async function getStockItemsService(): Promise<StockItemsService> {
  return new StockItemsService(await getDatabaseClient());
}
