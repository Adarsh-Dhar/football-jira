import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ConcernsRequestsRepository,
  toConcernsRequests,
} from "../repositories/concerns-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  concernsRequestsNotFound,
  concernsRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createConcernsRequestsEvent, concernsRequestsEventNames } from "../events/index.ts";
import {
  CONCERNS_REQUESTS_STATUSES,
  CONCERNS_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ConcernsRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateConcernsRequestsInput {
  playerId: string;
  summary: string;
}

export interface UpdateConcernsRequestsInput {
  playerId?: string;
  summary?: string;
  status?: string;
}


export class ConcernsRequestsService {
  private readonly repo: ConcernsRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ConcernsRequestsRepository(db);
  }

  async list(clubId: string, query: ConcernsRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONCERNS_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown concerns-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toConcernsRequests), total, page, limit);
  }

  async get(clubId: string, concerns_requestsId: string) {
    const row = await this.repo.findById(clubId, concerns_requestsId);
    if (!row) {
      throw concernsRequestsNotFound(concerns_requestsId);
    }
    return toConcernsRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateConcernsRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ConcernsRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        summary: input.summary,
      });

      await outbox.append(
        createConcernsRequestsEvent(
          "created",
          toConcernsRequests(row),
          domainEventMeta(clubId, actorId, "concerns_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toConcernsRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    concerns_requestsId: string,
    fields: UpdateConcernsRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, concerns_requestsId);
    if (!existing) {
      throw concernsRequestsNotFound(concerns_requestsId);
    }

    if (fields.status !== undefined) {
      if (!CONCERNS_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown concerns-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONCERNS_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw concernsRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ConcernsRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, concerns_requestsId, {
        playerId: fields.playerId,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw concernsRequestsNotFound(concerns_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "concerns_requests",
        concerns_requestsId,
        correlationId,
      );
      const mapped = toConcernsRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createConcernsRequestsEvent(
            fields.status as keyof typeof concernsRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createConcernsRequestsEvent(
          "updated",
          { concerns_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toConcernsRequests(updated);
  }

}

export async function getConcernsRequestsService(): Promise<ConcernsRequestsService> {
  return new ConcernsRequestsService(await getDatabaseClient());
}
