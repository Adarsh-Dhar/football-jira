import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AvailabilityFeedRepository,
  toAvailabilityFeedEntry,
} from "../repositories/availability-feed.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  availabilityFeedNotFound,
  availabilityFeedInvalidTransition,
  invalidInput,
} from "../errors/index.ts";
import { createAvailabilityFeedEvent } from "../events/index.ts";
import {
  AVAILABILITY_FEED_STATUSES,
  AVAILABILITY_FEED_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AvailabilityFeedListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAvailabilityFeedInput {
  playerId: string;
  availabilityStatus: string;
  sourceRef?: string;
  receivedAt?: string;
}

export interface UpdateAvailabilityFeedInput {
  availabilityStatus?: string;
  sourceRef?: string;
  receivedAt?: string;
  status?: string;
}

/**
 * Authorised availability received from the secured medical
 * platform. Only the authorised status crosses the boundary -
 * no diagnoses or clinical notes are stored here.
 */
export class AvailabilityFeedService {
  private readonly feed: AvailabilityFeedRepository;

  constructor(private readonly db: SqlClient) {
    this.feed = new AvailabilityFeedRepository(db);
  }

  async list(clubId: string, query: AvailabilityFeedListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !AVAILABILITY_FEED_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown availability status: ${query.status}`);
    }

    const { rows, total } = await this.feed.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAvailabilityFeedEntry), total, page, limit);
  }

  async get(clubId: string, entryId: string) {
    const row = await this.feed.findById(clubId, entryId);
    if (!row) {
      throw availabilityFeedNotFound(entryId);
    }
    return toAvailabilityFeedEntry(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAvailabilityFeedInput,
    correlationId?: string,
  ) {
    const entry = await withTransaction(this.db, async (tx) => {
      const repo = new AvailabilityFeedRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        availabilityStatus: input.availabilityStatus,
        sourceRef: input.sourceRef,
        receivedAt: input.receivedAt,
      });

      await outbox.append(
        createAvailabilityFeedEvent(
          "received",
          toAvailabilityFeedEntry(row),
          domainEventMeta(
            clubId,
            actorId,
            "availability_feed",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAvailabilityFeedEntry(entry);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    entryId: string,
    fields: UpdateAvailabilityFeedInput,
    correlationId?: string,
  ) {
    const existing = await this.feed.findById(clubId, entryId);
    if (!existing) {
      throw availabilityFeedNotFound(entryId);
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (
        !AVAILABILITY_FEED_STATUSES.includes(fields.status as never)
      ) {
        throw invalidInput(`Unknown availability status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AVAILABILITY_FEED_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw availabilityFeedInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AvailabilityFeedRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, entryId, {
        availabilityStatus: fields.availabilityStatus,
        sourceRef: fields.sourceRef,
        receivedAt: fields.receivedAt,
        status: fields.status,
      });
      if (!row) {
        throw availabilityFeedNotFound(entryId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "availability_feed",
        entryId,
        correlationId,
      );
      const mapped = toAvailabilityFeedEntry(row);

      if (fields.status && fields.status !== existing.status) {
        const key =
          fields.status === "applied" || fields.status === "rejected"
            ? fields.status
            : "updated";
        await outbox.append(
          createAvailabilityFeedEvent(key as never, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createAvailabilityFeedEvent(
            "updated",
            { entry: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toAvailabilityFeedEntry(updated);
  }
}

export async function getAvailabilityFeedService(): Promise<AvailabilityFeedService> {
  return new AvailabilityFeedService(await getDatabaseClient());
}
