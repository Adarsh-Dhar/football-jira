import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AppealDeadlinesRepository,
  toAppealDeadlines,
} from "../repositories/appeal-deadlines.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  appealDeadlinesNotFound,
  appealDeadlinesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAppealDeadlinesEvent, appealDeadlinesEventNames } from "../events/index.ts";
import {
  APPEAL_DEADLINES_STATUSES,
  APPEAL_DEADLINES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AppealDeadlinesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAppealDeadlinesInput {
  noticeId: string;
  dueOn: string;
}

export interface UpdateAppealDeadlinesInput {
  noticeId?: string;
  dueOn?: string;
  status?: string;
}


export class AppealDeadlinesService {
  private readonly repo: AppealDeadlinesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AppealDeadlinesRepository(db);
  }

  async list(clubId: string, query: AppealDeadlinesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !APPEAL_DEADLINES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown appeal-deadlines status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAppealDeadlines), total, page, limit);
  }

  async get(clubId: string, appeal_deadlinesId: string) {
    const row = await this.repo.findById(clubId, appeal_deadlinesId);
    if (!row) {
      throw appealDeadlinesNotFound(appeal_deadlinesId);
    }
    return toAppealDeadlines(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAppealDeadlinesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AppealDeadlinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        noticeId: input.noticeId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createAppealDeadlinesEvent(
          "created",
          toAppealDeadlines(row),
          domainEventMeta(clubId, actorId, "appeal_deadlines", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAppealDeadlines(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    appeal_deadlinesId: string,
    fields: UpdateAppealDeadlinesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, appeal_deadlinesId);
    if (!existing) {
      throw appealDeadlinesNotFound(appeal_deadlinesId);
    }

    if (fields.status !== undefined) {
      if (!APPEAL_DEADLINES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown appeal-deadlines status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          APPEAL_DEADLINES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw appealDeadlinesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppealDeadlinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appeal_deadlinesId, {
        noticeId: fields.noticeId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw appealDeadlinesNotFound(appeal_deadlinesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "appeal_deadlines",
        appeal_deadlinesId,
        correlationId,
      );
      const mapped = toAppealDeadlines(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAppealDeadlinesEvent(
            fields.status as keyof typeof appealDeadlinesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAppealDeadlinesEvent(
          "updated",
          { appeal_deadlinesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAppealDeadlines(updated);
  }

}

export async function getAppealDeadlinesService(): Promise<AppealDeadlinesService> {
  return new AppealDeadlinesService(await getDatabaseClient());
}
