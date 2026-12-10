import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StockLevelsRepository,
  toStockLevels,
} from "../repositories/stock-levels.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  stockLevelsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createStockLevelsEvent, stockLevelsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface StockLevelsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateStockLevelsInput {
  itemId: string;
  location?: string;
  quantity: number;
}

export interface UpdateStockLevelsInput {
  itemId?: string;
  location?: string;
  quantity?: number;
}


export class StockLevelsService {
  private readonly repo: StockLevelsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new StockLevelsRepository(db);
  }

  async list(clubId: string, query: StockLevelsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toStockLevels), total, page, limit);
  }

  async get(clubId: string, stock_levelsId: string) {
    const row = await this.repo.findById(clubId, stock_levelsId);
    if (!row) {
      throw stockLevelsNotFound(stock_levelsId);
    }
    return toStockLevels(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStockLevelsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new StockLevelsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        itemId: input.itemId,
        location: input.location,
        quantity: input.quantity,
      });

      await outbox.append(
        createStockLevelsEvent(
          "created",
          toStockLevels(row),
          domainEventMeta(clubId, actorId, "stock_levels", row.id, correlationId),
        ),
      );
      return row;
    });

    return toStockLevels(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    stock_levelsId: string,
    fields: UpdateStockLevelsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, stock_levelsId);
    if (!existing) {
      throw stockLevelsNotFound(stock_levelsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StockLevelsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, stock_levelsId, {
        itemId: fields.itemId,
        location: fields.location,
        quantity: fields.quantity,
      });
      if (!row) {
        throw stockLevelsNotFound(stock_levelsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "stock_levels",
        stock_levelsId,
        correlationId,
      );
      const mapped = toStockLevels(row);



      await outbox.append(
        createStockLevelsEvent(
          "updated",
          { stock_levelsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toStockLevels(updated);
  }

}

export async function getStockLevelsService(): Promise<StockLevelsService> {
  return new StockLevelsService(await getDatabaseClient());
}
