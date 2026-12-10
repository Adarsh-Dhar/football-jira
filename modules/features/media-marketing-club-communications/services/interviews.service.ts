import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InterviewsRepository,
  toInterviews,
} from "../repositories/interviews.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  interviewsNotFound,
  interviewsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInterviewsEvent, interviewsEventNames } from "../events/index.ts";
import {
  INTERVIEWS_STATUSES,
  INTERVIEWS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface InterviewsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateInterviewsInput {
  title: string;
  playerId?: string;
  outlet?: string;
  startsAt?: string;
}

export interface UpdateInterviewsInput {
  title?: string;
  playerId?: string;
  outlet?: string;
  startsAt?: string;
  status?: string;
}


export class InterviewsService {
  private readonly repo: InterviewsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new InterviewsRepository(db);
  }

  async list(clubId: string, query: InterviewsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INTERVIEWS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown interviews status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toInterviews), total, page, limit);
  }

  async get(clubId: string, interviewsId: string) {
    const row = await this.repo.findById(clubId, interviewsId);
    if (!row) {
      throw interviewsNotFound(interviewsId);
    }
    return toInterviews(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInterviewsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new InterviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        outlet: input.outlet,
        startsAt: input.startsAt,
      });

      await outbox.append(
        createInterviewsEvent(
          "created",
          toInterviews(row),
          domainEventMeta(clubId, actorId, "interviews", row.id, correlationId),
        ),
      );
      return row;
    });

    return toInterviews(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    interviewsId: string,
    fields: UpdateInterviewsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, interviewsId);
    if (!existing) {
      throw interviewsNotFound(interviewsId);
    }

    if (fields.status !== undefined) {
      if (!INTERVIEWS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown interviews status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INTERVIEWS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw interviewsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InterviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, interviewsId, {
        title: fields.title,
        playerId: fields.playerId,
        outlet: fields.outlet,
        startsAt: fields.startsAt,
        status: fields.status,
      });
      if (!row) {
        throw interviewsNotFound(interviewsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "interviews",
        interviewsId,
        correlationId,
      );
      const mapped = toInterviews(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createInterviewsEvent(
            fields.status as keyof typeof interviewsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createInterviewsEvent(
          "updated",
          { interviewsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toInterviews(updated);
  }

}

export async function getInterviewsService(): Promise<InterviewsService> {
  return new InterviewsService(await getDatabaseClient());
}
