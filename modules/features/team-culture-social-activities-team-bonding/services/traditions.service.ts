import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TraditionsRepository,
  toTraditions,
} from "../repositories/traditions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  traditionsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTraditionsEvent, traditionsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface TraditionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTraditionsInput {
  title: string;
  description?: string;
}

export interface UpdateTraditionsInput {
  title?: string;
  description?: string;
}


export class TraditionsService {
  private readonly repo: TraditionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TraditionsRepository(db);
  }

  async list(clubId: string, query: TraditionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toTraditions), total, page, limit);
  }

  async get(clubId: string, traditionsId: string) {
    const row = await this.repo.findById(clubId, traditionsId);
    if (!row) {
      throw traditionsNotFound(traditionsId);
    }
    return toTraditions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTraditionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TraditionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        description: input.description,
      });

      await outbox.append(
        createTraditionsEvent(
          "created",
          toTraditions(row),
          domainEventMeta(clubId, actorId, "traditions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTraditions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    traditionsId: string,
    fields: UpdateTraditionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, traditionsId);
    if (!existing) {
      throw traditionsNotFound(traditionsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TraditionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, traditionsId, {
        title: fields.title,
        description: fields.description,
      });
      if (!row) {
        throw traditionsNotFound(traditionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "traditions",
        traditionsId,
        correlationId,
      );
      const mapped = toTraditions(row);



      await outbox.append(
        createTraditionsEvent(
          "updated",
          { traditionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTraditions(updated);
  }

}

export async function getTraditionsService(): Promise<TraditionsService> {
  return new TraditionsService(await getDatabaseClient());
}
