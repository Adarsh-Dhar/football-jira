import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SupportRequestsRepository,
  toSupportRequests,
} from "../repositories/support-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  supportRequestsNotFound,
  supportRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSupportRequestsEvent, supportRequestsEventNames } from "../events/index.ts";
import {
  SUPPORT_REQUESTS_STATUSES,
  SUPPORT_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SupportRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSupportRequestsInput {
  playerId: string;
  requestType: string;
}

export interface UpdateSupportRequestsInput {
  playerId?: string;
  requestType?: string;
  status?: string;
}


export class SupportRequestsService {
  private readonly repo: SupportRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SupportRequestsRepository(db);
  }

  async list(clubId: string, query: SupportRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SUPPORT_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown support-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSupportRequests), total, page, limit);
  }

  async get(clubId: string, support_requestsId: string) {
    const row = await this.repo.findById(clubId, support_requestsId);
    if (!row) {
      throw supportRequestsNotFound(support_requestsId);
    }
    return toSupportRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSupportRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SupportRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        requestType: input.requestType,
      });

      await outbox.append(
        createSupportRequestsEvent(
          "created",
          toSupportRequests(row),
          domainEventMeta(clubId, actorId, "support_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSupportRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    support_requestsId: string,
    fields: UpdateSupportRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, support_requestsId);
    if (!existing) {
      throw supportRequestsNotFound(support_requestsId);
    }

    if (fields.status !== undefined) {
      if (!SUPPORT_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown support-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SUPPORT_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw supportRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SupportRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, support_requestsId, {
        playerId: fields.playerId,
        requestType: fields.requestType,
        status: fields.status,
      });
      if (!row) {
        throw supportRequestsNotFound(support_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "support_requests",
        support_requestsId,
        correlationId,
      );
      const mapped = toSupportRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSupportRequestsEvent(
            fields.status as keyof typeof supportRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSupportRequestsEvent(
          "updated",
          { support_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSupportRequests(updated);
  }

}

export async function getSupportRequestsService(): Promise<SupportRequestsService> {
  return new SupportRequestsService(await getDatabaseClient());
}
