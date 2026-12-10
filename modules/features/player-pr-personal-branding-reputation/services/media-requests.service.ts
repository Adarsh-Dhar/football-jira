import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MediaRequestsRepository,
  toMediaRequests,
} from "../repositories/media-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  mediaRequestsNotFound,
  mediaRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMediaRequestsEvent, mediaRequestsEventNames } from "../events/index.ts";
import {
  MEDIA_REQUESTS_STATUSES,
  MEDIA_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MediaRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMediaRequestsInput {
  outlet: string;
  requestType: string;
  requestedFor?: string;
  playerId?: string;
}

export interface UpdateMediaRequestsInput {
  outlet?: string;
  requestType?: string;
  requestedFor?: string;
  playerId?: string;
  status?: string;
}


export class MediaRequestsService {
  private readonly repo: MediaRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MediaRequestsRepository(db);
  }

  async list(clubId: string, query: MediaRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MEDIA_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown media-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMediaRequests), total, page, limit);
  }

  async get(clubId: string, media_requestsId: string) {
    const row = await this.repo.findById(clubId, media_requestsId);
    if (!row) {
      throw mediaRequestsNotFound(media_requestsId);
    }
    return toMediaRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMediaRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MediaRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        outlet: input.outlet,
        requestType: input.requestType,
        requestedFor: input.requestedFor,
        playerId: input.playerId,
      });

      await outbox.append(
        createMediaRequestsEvent(
          "created",
          toMediaRequests(row),
          domainEventMeta(clubId, actorId, "media_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMediaRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    media_requestsId: string,
    fields: UpdateMediaRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, media_requestsId);
    if (!existing) {
      throw mediaRequestsNotFound(media_requestsId);
    }

    if (fields.status !== undefined) {
      if (!MEDIA_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown media-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MEDIA_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw mediaRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MediaRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, media_requestsId, {
        outlet: fields.outlet,
        requestType: fields.requestType,
        requestedFor: fields.requestedFor,
        playerId: fields.playerId,
        status: fields.status,
      });
      if (!row) {
        throw mediaRequestsNotFound(media_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "media_requests",
        media_requestsId,
        correlationId,
      );
      const mapped = toMediaRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMediaRequestsEvent(
            fields.status as keyof typeof mediaRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMediaRequestsEvent(
          "updated",
          { media_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMediaRequests(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    media_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      media_requestsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> approved */
  async reject(
    clubId: string,
    actorId: string | undefined,
    media_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      media_requestsId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    media_requestsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, media_requestsId);
    if (!existing) {
      throw mediaRequestsNotFound(media_requestsId);
    }
    if (
      !isValidTransition(
        MEDIA_REQUESTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw mediaRequestsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MediaRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, media_requestsId, {
        status: targetStatus,
      });
      if (!row) {
        throw mediaRequestsNotFound(media_requestsId);
      }

      await outbox.append(
        createMediaRequestsEvent(
          targetStatus as keyof typeof mediaRequestsEventNames,
          toMediaRequests(row),
          domainEventMeta(
            clubId,
            actorId,
            "media_requests",
            media_requestsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toMediaRequests(updated);
  }

}

export async function getMediaRequestsService(): Promise<MediaRequestsService> {
  return new MediaRequestsService(await getDatabaseClient());
}
