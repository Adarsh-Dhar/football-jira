import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExitInterviewsRepository,
  toExitInterviews,
} from "../repositories/exit-interviews.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  exitInterviewsNotFound,
  exitInterviewsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExitInterviewsEvent, exitInterviewsEventNames } from "../events/index.ts";
import {
  EXIT_INTERVIEWS_STATUSES,
  EXIT_INTERVIEWS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ExitInterviewsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExitInterviewsInput {
  playerId: string;
  conductedOn?: string;
  summaryRef?: string;
}

export interface UpdateExitInterviewsInput {
  playerId?: string;
  conductedOn?: string;
  summaryRef?: string;
  status?: string;
}


export class ExitInterviewsService {
  private readonly repo: ExitInterviewsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExitInterviewsRepository(db);
  }

  async list(clubId: string, query: ExitInterviewsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EXIT_INTERVIEWS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown exit-interviews status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toExitInterviews), total, page, limit);
  }

  async get(clubId: string, exit_interviewsId: string) {
    const row = await this.repo.findById(clubId, exit_interviewsId);
    if (!row) {
      throw exitInterviewsNotFound(exit_interviewsId);
    }
    return toExitInterviews(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExitInterviewsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExitInterviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        conductedOn: input.conductedOn,
        summaryRef: input.summaryRef,
      });

      await outbox.append(
        createExitInterviewsEvent(
          "created",
          toExitInterviews(row),
          domainEventMeta(clubId, actorId, "exit_interviews", row.id, correlationId),
        ),
      );
      return row;
    });

    return toExitInterviews(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    exit_interviewsId: string,
    fields: UpdateExitInterviewsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, exit_interviewsId);
    if (!existing) {
      throw exitInterviewsNotFound(exit_interviewsId);
    }

    if (fields.status !== undefined) {
      if (!EXIT_INTERVIEWS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown exit-interviews status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EXIT_INTERVIEWS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw exitInterviewsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExitInterviewsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, exit_interviewsId, {
        playerId: fields.playerId,
        conductedOn: fields.conductedOn,
        summaryRef: fields.summaryRef,
        status: fields.status,
      });
      if (!row) {
        throw exitInterviewsNotFound(exit_interviewsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "exit_interviews",
        exit_interviewsId,
        correlationId,
      );
      const mapped = toExitInterviews(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createExitInterviewsEvent(
            fields.status as keyof typeof exitInterviewsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createExitInterviewsEvent(
          "updated",
          { exit_interviewsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExitInterviews(updated);
  }

}

export async function getExitInterviewsService(): Promise<ExitInterviewsService> {
  return new ExitInterviewsService(await getDatabaseClient());
}
