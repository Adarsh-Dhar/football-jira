import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FeedbackRepository,
  toFeedback,
} from "../repositories/feedback.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  feedbackNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFeedbackEvent, feedbackEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface FeedbackListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFeedbackInput {
  mealPlanId?: string;
  rating?: number;
  comments?: string;
}

export interface UpdateFeedbackInput {
  mealPlanId?: string;
  rating?: number;
  comments?: string;
}


export class FeedbackService {
  private readonly repo: FeedbackRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FeedbackRepository(db);
  }

  async list(clubId: string, query: FeedbackListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toFeedback), total, page, limit);
  }

  async get(clubId: string, feedbackId: string) {
    const row = await this.repo.findById(clubId, feedbackId);
    if (!row) {
      throw feedbackNotFound(feedbackId);
    }
    return toFeedback(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFeedbackInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FeedbackRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        mealPlanId: input.mealPlanId,
        rating: input.rating,
        comments: input.comments,
      });

      await outbox.append(
        createFeedbackEvent(
          "created",
          toFeedback(row),
          domainEventMeta(clubId, actorId, "feedback", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFeedback(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    feedbackId: string,
    fields: UpdateFeedbackInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, feedbackId);
    if (!existing) {
      throw feedbackNotFound(feedbackId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FeedbackRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, feedbackId, {
        mealPlanId: fields.mealPlanId,
        rating: fields.rating,
        comments: fields.comments,
      });
      if (!row) {
        throw feedbackNotFound(feedbackId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "feedback",
        feedbackId,
        correlationId,
      );
      const mapped = toFeedback(row);



      await outbox.append(
        createFeedbackEvent(
          "updated",
          { feedbackId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFeedback(updated);
  }

}

export async function getFeedbackService(): Promise<FeedbackService> {
  return new FeedbackService(await getDatabaseClient());
}
