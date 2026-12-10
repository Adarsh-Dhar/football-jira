import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CateringOrdersRepository,
  toCateringOrders,
} from "../repositories/catering-orders.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  cateringOrdersNotFound,
  cateringOrdersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCateringOrdersEvent, cateringOrdersEventNames } from "../events/index.ts";
import {
  CATERING_ORDERS_STATUSES,
  CATERING_ORDERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CateringOrdersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCateringOrdersInput {
  supplierId?: string;
  eventRef?: string;
  orderDate?: string;
}

export interface UpdateCateringOrdersInput {
  supplierId?: string;
  eventRef?: string;
  orderDate?: string;
  status?: string;
}


export class CateringOrdersService {
  private readonly repo: CateringOrdersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CateringOrdersRepository(db);
  }

  async list(clubId: string, query: CateringOrdersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CATERING_ORDERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown catering-orders status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCateringOrders), total, page, limit);
  }

  async get(clubId: string, catering_ordersId: string) {
    const row = await this.repo.findById(clubId, catering_ordersId);
    if (!row) {
      throw cateringOrdersNotFound(catering_ordersId);
    }
    return toCateringOrders(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCateringOrdersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CateringOrdersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        supplierId: input.supplierId,
        eventRef: input.eventRef,
        orderDate: input.orderDate,
      });

      await outbox.append(
        createCateringOrdersEvent(
          "created",
          toCateringOrders(row),
          domainEventMeta(clubId, actorId, "catering_orders", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCateringOrders(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    catering_ordersId: string,
    fields: UpdateCateringOrdersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, catering_ordersId);
    if (!existing) {
      throw cateringOrdersNotFound(catering_ordersId);
    }

    if (fields.status !== undefined) {
      if (!CATERING_ORDERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown catering-orders status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CATERING_ORDERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw cateringOrdersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CateringOrdersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, catering_ordersId, {
        supplierId: fields.supplierId,
        eventRef: fields.eventRef,
        orderDate: fields.orderDate,
        status: fields.status,
      });
      if (!row) {
        throw cateringOrdersNotFound(catering_ordersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "catering_orders",
        catering_ordersId,
        correlationId,
      );
      const mapped = toCateringOrders(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCateringOrdersEvent(
            fields.status as keyof typeof cateringOrdersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCateringOrdersEvent(
          "updated",
          { catering_ordersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCateringOrders(updated);
  }

}

export async function getCateringOrdersService(): Promise<CateringOrdersService> {
  return new CateringOrdersService(await getDatabaseClient());
}
