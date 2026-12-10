import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SupplyRepository,
  toSupply,
} from "../repositories/supply.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  supplyNotFound,
  supplyInvalidQuantity,
} from "../errors/index.ts";
import { createSupplyEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface SupplyListQuery {
  search?: string;
  lowStock?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateSupplyInput {
  item: string;
  quantity?: number;
  reorderLevel?: number;
}

export interface UpdateSupplyInput {
  item?: string;
  quantity?: number;
  reorderLevel?: number;
}

function assertNonNegative(value: number | undefined, field: string) {
  if (value !== undefined && value < 0) {
    throw supplyInvalidQuantity({ field, value });
  }
}

export class SupplyService {
  private readonly supplies: SupplyRepository;

  constructor(private readonly db: SqlClient) {
    this.supplies = new SupplyRepository(db);
  }

  async list(clubId: string, query: SupplyListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.supplies.list(clubId, {
      search: query.search,
      lowStock: query.lowStock,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSupply), total, page, limit);
  }

  async get(clubId: string, supplyId: string) {
    const row = await this.supplies.findById(clubId, supplyId);
    if (!row) {
      throw supplyNotFound(supplyId);
    }
    return toSupply(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSupplyInput,
    correlationId?: string,
  ) {
    assertNonNegative(input.quantity, "quantity");
    assertNonNegative(input.reorderLevel, "reorderLevel");

    const supply = await withTransaction(this.db, async (tx) => {
      const repo = new SupplyRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        item: input.item,
        quantity: input.quantity,
        reorderLevel: input.reorderLevel,
      });

      await outbox.append(
        createSupplyEvent(
          "created",
          toSupply(row),
          domainEventMeta(
            clubId,
            actorId,
            "supply",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSupply(supply);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    supplyId: string,
    fields: UpdateSupplyInput,
    correlationId?: string,
  ) {
    const existing = await this.supplies.findById(clubId, supplyId);
    if (!existing) {
      throw supplyNotFound(supplyId);
    }

    assertNonNegative(fields.quantity ?? undefined, "quantity");
    assertNonNegative(fields.reorderLevel ?? undefined, "reorderLevel");

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SupplyRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, supplyId, {
        item: fields.item,
        quantity: fields.quantity,
        reorderLevel: fields.reorderLevel,
      });
      if (!row) {
        throw supplyNotFound(supplyId);
      }

      await outbox.append(
        createSupplyEvent(
          "updated",
          {
            supply: toSupply(row),
            changes: Object.keys(fields),
          },
          domainEventMeta(
            clubId,
            actorId,
            "supply",
            supplyId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSupply(updated);
  }
}

export async function getSupplyService(): Promise<SupplyService> {
  return new SupplyService(await getDatabaseClient());
}
