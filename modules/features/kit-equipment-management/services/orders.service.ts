import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OrdersRepository,
  toOrders,
} from "../repositories/orders.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  ordersNotFound,
  ordersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createOrdersEvent, ordersEventNames } from "../events/index.ts";
import {
  ORDERS_STATUSES,
  ORDERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface OrdersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateOrdersInput {
  supplier: string;
  description: string;
  orderedOn?: string;
}

export interface UpdateOrdersInput {
  supplier?: string;
  description?: string;
  orderedOn?: string;
  status?: string;
}


export class OrdersService {
  private readonly repo: OrdersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new OrdersRepository(db);
  }

  async list(clubId: string, query: OrdersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ORDERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown orders status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toOrders), total, page, limit);
  }

  async get(clubId: string, ordersId: string) {
    const row = await this.repo.findById(clubId, ordersId);
    if (!row) {
      throw ordersNotFound(ordersId);
    }
    return toOrders(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOrdersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new OrdersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        supplier: input.supplier,
        description: input.description,
        orderedOn: input.orderedOn,
      });

      await outbox.append(
        createOrdersEvent(
          "created",
          toOrders(row),
          domainEventMeta(clubId, actorId, "orders", row.id, correlationId),
        ),
      );
      return row;
    });

    return toOrders(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    ordersId: string,
    fields: UpdateOrdersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, ordersId);
    if (!existing) {
      throw ordersNotFound(ordersId);
    }

    if (fields.status !== undefined) {
      if (!ORDERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown orders status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ORDERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw ordersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OrdersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, ordersId, {
        supplier: fields.supplier,
        description: fields.description,
        orderedOn: fields.orderedOn,
        status: fields.status,
      });
      if (!row) {
        throw ordersNotFound(ordersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "orders",
        ordersId,
        correlationId,
      );
      const mapped = toOrders(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createOrdersEvent(
            fields.status as keyof typeof ordersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createOrdersEvent(
          "updated",
          { ordersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toOrders(updated);
  }
  /** approve -> requested */
  async approve(
    clubId: string,
    actorId: string | undefined,
    ordersId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      ordersId,
      "requested",
      correlationId,
    );
  }
  /** reject -> requested */
  async reject(
    clubId: string,
    actorId: string | undefined,
    ordersId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      ordersId,
      "requested",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    ordersId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, ordersId);
    if (!existing) {
      throw ordersNotFound(ordersId);
    }
    if (
      !isValidTransition(
        ORDERS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw ordersInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OrdersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, ordersId, {
        status: targetStatus,
      });
      if (!row) {
        throw ordersNotFound(ordersId);
      }

      await outbox.append(
        createOrdersEvent(
          targetStatus as keyof typeof ordersEventNames,
          toOrders(row),
          domainEventMeta(
            clubId,
            actorId,
            "orders",
            ordersId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toOrders(updated);
  }

}

export async function getOrdersService(): Promise<OrdersService> {
  return new OrdersService(await getDatabaseClient());
}
