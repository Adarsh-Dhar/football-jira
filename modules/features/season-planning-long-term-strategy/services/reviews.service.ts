import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReviewsRepository,
  toReviews,
} from "../repositories/reviews.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  reviewsNotFound,
  reviewsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReviewsEvent, reviewsEventNames } from "../events/index.ts";
import {
  REVIEWS_STATUSES,
  REVIEWS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReviewsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateReviewsInput {
  title: string;
  seasonId?: string;
  reviewType?: string;
  findings?: string;
}

export interface UpdateReviewsInput {
  title?: string;
  seasonId?: string;
  reviewType?: string;
  findings?: string;
  status?: string;
}


export class ReviewsService {
  private readonly repo: ReviewsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ReviewsRepository(db);
  }

  async list(clubId: string, query: ReviewsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REVIEWS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown reviews status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReviews), total, page, limit);
  }

  async get(clubId: string, reviewsId: string) {
    const row = await this.repo.findById(clubId, reviewsId);
    if (!row) {
      throw reviewsNotFound(reviewsId);
    }
    return toReviews(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReviewsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ReviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        reviewType: input.reviewType,
        findings: input.findings,
      });

      await outbox.append(
        createReviewsEvent(
          "created",
          toReviews(row),
          domainEventMeta(clubId, actorId, "reviews", row.id, correlationId),
        ),
      );
      return row;
    });

    return toReviews(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reviewsId: string,
    fields: UpdateReviewsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reviewsId);
    if (!existing) {
      throw reviewsNotFound(reviewsId);
    }

    if (fields.status !== undefined) {
      if (!REVIEWS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown reviews status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REVIEWS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw reviewsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reviewsId, {
        title: fields.title,
        seasonId: fields.seasonId,
        reviewType: fields.reviewType,
        findings: fields.findings,
        status: fields.status,
      });
      if (!row) {
        throw reviewsNotFound(reviewsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "reviews",
        reviewsId,
        correlationId,
      );
      const mapped = toReviews(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createReviewsEvent(
            fields.status as keyof typeof reviewsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createReviewsEvent(
          "updated",
          { reviewsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toReviews(updated);
  }
  /** complete -> completed */
  async complete(
    clubId: string,
    actorId: string | undefined,
    reviewsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      reviewsId,
      "completed",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    reviewsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reviewsId);
    if (!existing) {
      throw reviewsNotFound(reviewsId);
    }
    if (
      !isValidTransition(
        REVIEWS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw reviewsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reviewsId, {
        status: targetStatus,
      });
      if (!row) {
        throw reviewsNotFound(reviewsId);
      }

      await outbox.append(
        createReviewsEvent(
          targetStatus as keyof typeof reviewsEventNames,
          toReviews(row),
          domainEventMeta(
            clubId,
            actorId,
            "reviews",
            reviewsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toReviews(updated);
  }

}

export async function getReviewsService(): Promise<ReviewsService> {
  return new ReviewsService(await getDatabaseClient());
}
