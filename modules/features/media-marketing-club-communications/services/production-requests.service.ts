import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ProductionRequestsRepository,
  toProductionRequests,
} from "../repositories/production-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  productionRequestsNotFound,
  productionRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createProductionRequestsEvent, productionRequestsEventNames } from "../events/index.ts";
import {
  PRODUCTION_REQUESTS_STATUSES,
  PRODUCTION_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ProductionRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateProductionRequestsInput {
  title: string;
  requestType?: string;
  dueOn?: string;
}

export interface UpdateProductionRequestsInput {
  title?: string;
  requestType?: string;
  dueOn?: string;
  status?: string;
}


export class ProductionRequestsService {
  private readonly repo: ProductionRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ProductionRequestsRepository(db);
  }

  async list(clubId: string, query: ProductionRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PRODUCTION_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown production-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toProductionRequests), total, page, limit);
  }

  async get(clubId: string, production_requestsId: string) {
    const row = await this.repo.findById(clubId, production_requestsId);
    if (!row) {
      throw productionRequestsNotFound(production_requestsId);
    }
    return toProductionRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateProductionRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ProductionRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        requestType: input.requestType,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createProductionRequestsEvent(
          "created",
          toProductionRequests(row),
          domainEventMeta(clubId, actorId, "production_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toProductionRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    production_requestsId: string,
    fields: UpdateProductionRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, production_requestsId);
    if (!existing) {
      throw productionRequestsNotFound(production_requestsId);
    }

    if (fields.status !== undefined) {
      if (!PRODUCTION_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown production-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PRODUCTION_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw productionRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProductionRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, production_requestsId, {
        title: fields.title,
        requestType: fields.requestType,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw productionRequestsNotFound(production_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "production_requests",
        production_requestsId,
        correlationId,
      );
      const mapped = toProductionRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createProductionRequestsEvent(
            fields.status as keyof typeof productionRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createProductionRequestsEvent(
          "updated",
          { production_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toProductionRequests(updated);
  }

}

export async function getProductionRequestsService(): Promise<ProductionRequestsService> {
  return new ProductionRequestsService(await getDatabaseClient());
}
