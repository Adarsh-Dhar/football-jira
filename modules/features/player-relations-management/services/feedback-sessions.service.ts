import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FeedbackSessionsRepository,
  toFeedbackSessions,
} from "../repositories/feedback-sessions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  feedbackSessionsNotFound,
  feedbackSessionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFeedbackSessionsEvent, feedbackSessionsEventNames } from "../events/index.ts";
import {
  FEEDBACK_SESSIONS_STATUSES,
  FEEDBACK_SESSIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FeedbackSessionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFeedbackSessionsInput {
  playerId: string;
  heldOn?: string;
  summaryRef?: string;
}

export interface UpdateFeedbackSessionsInput {
  playerId?: string;
  heldOn?: string;
  summaryRef?: string;
  status?: string;
}


export class FeedbackSessionsService {
  private readonly repo: FeedbackSessionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FeedbackSessionsRepository(db);
  }

  async list(clubId: string, query: FeedbackSessionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FEEDBACK_SESSIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown feedback-sessions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFeedbackSessions), total, page, limit);
  }

  async get(clubId: string, feedback_sessionsId: string) {
    const row = await this.repo.findById(clubId, feedback_sessionsId);
    if (!row) {
      throw feedbackSessionsNotFound(feedback_sessionsId);
    }
    return toFeedbackSessions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFeedbackSessionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FeedbackSessionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        heldOn: input.heldOn,
        summaryRef: input.summaryRef,
      });

      await outbox.append(
        createFeedbackSessionsEvent(
          "created",
          toFeedbackSessions(row),
          domainEventMeta(clubId, actorId, "feedback_sessions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFeedbackSessions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    feedback_sessionsId: string,
    fields: UpdateFeedbackSessionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, feedback_sessionsId);
    if (!existing) {
      throw feedbackSessionsNotFound(feedback_sessionsId);
    }

    if (fields.status !== undefined) {
      if (!FEEDBACK_SESSIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown feedback-sessions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FEEDBACK_SESSIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw feedbackSessionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FeedbackSessionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, feedback_sessionsId, {
        playerId: fields.playerId,
        heldOn: fields.heldOn,
        summaryRef: fields.summaryRef,
        status: fields.status,
      });
      if (!row) {
        throw feedbackSessionsNotFound(feedback_sessionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "feedback_sessions",
        feedback_sessionsId,
        correlationId,
      );
      const mapped = toFeedbackSessions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createFeedbackSessionsEvent(
            fields.status as keyof typeof feedbackSessionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createFeedbackSessionsEvent(
          "updated",
          { feedback_sessionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFeedbackSessions(updated);
  }

}

export async function getFeedbackSessionsService(): Promise<FeedbackSessionsService> {
  return new FeedbackSessionsService(await getDatabaseClient());
}
