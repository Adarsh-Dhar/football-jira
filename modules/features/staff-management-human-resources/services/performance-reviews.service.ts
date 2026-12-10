import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PerformanceReviewsRepository,
  toPerformanceReviews,
} from "../repositories/performance-reviews.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  performanceReviewsNotFound,
  performanceReviewsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPerformanceReviewsEvent, performanceReviewsEventNames } from "../events/index.ts";
import {
  PERFORMANCE_REVIEWS_STATUSES,
  PERFORMANCE_REVIEWS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PerformanceReviewsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePerformanceReviewsInput {
  staffId: string;
  reviewOn?: string;
  summaryRef?: string;
}

export interface UpdatePerformanceReviewsInput {
  staffId?: string;
  reviewOn?: string;
  summaryRef?: string;
  status?: string;
}


export class PerformanceReviewsService {
  private readonly repo: PerformanceReviewsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PerformanceReviewsRepository(db);
  }

  async list(clubId: string, query: PerformanceReviewsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PERFORMANCE_REVIEWS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown performance-reviews status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPerformanceReviews), total, page, limit);
  }

  async get(clubId: string, performance_reviewsId: string) {
    const row = await this.repo.findById(clubId, performance_reviewsId);
    if (!row) {
      throw performanceReviewsNotFound(performance_reviewsId);
    }
    return toPerformanceReviews(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePerformanceReviewsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PerformanceReviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        reviewOn: input.reviewOn,
        summaryRef: input.summaryRef,
      });

      await outbox.append(
        createPerformanceReviewsEvent(
          "created",
          toPerformanceReviews(row),
          domainEventMeta(clubId, actorId, "performance_reviews", row.id, correlationId),
        ),
      );
      return row;
    });

    return toPerformanceReviews(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    performance_reviewsId: string,
    fields: UpdatePerformanceReviewsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, performance_reviewsId);
    if (!existing) {
      throw performanceReviewsNotFound(performance_reviewsId);
    }

    if (fields.status !== undefined) {
      if (!PERFORMANCE_REVIEWS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown performance-reviews status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PERFORMANCE_REVIEWS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw performanceReviewsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PerformanceReviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, performance_reviewsId, {
        staffId: fields.staffId,
        reviewOn: fields.reviewOn,
        summaryRef: fields.summaryRef,
        status: fields.status,
      });
      if (!row) {
        throw performanceReviewsNotFound(performance_reviewsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "performance_reviews",
        performance_reviewsId,
        correlationId,
      );
      const mapped = toPerformanceReviews(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPerformanceReviewsEvent(
            fields.status as keyof typeof performanceReviewsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPerformanceReviewsEvent(
          "updated",
          { performance_reviewsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPerformanceReviews(updated);
  }

}

export async function getPerformanceReviewsService(): Promise<PerformanceReviewsService> {
  return new PerformanceReviewsService(await getDatabaseClient());
}
