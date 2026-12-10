import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SurveysRepository,
  toSurveys,
} from "../repositories/surveys.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  surveysNotFound,
  surveysInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSurveysEvent, surveysEventNames } from "../events/index.ts";
import {
  SURVEYS_STATUSES,
  SURVEYS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SurveysListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSurveysInput {
  title: string;
  opensOn?: string;
  closesOn?: string;
}

export interface UpdateSurveysInput {
  title?: string;
  opensOn?: string;
  closesOn?: string;
  status?: string;
}


export class SurveysService {
  private readonly repo: SurveysRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SurveysRepository(db);
  }

  async list(clubId: string, query: SurveysListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SURVEYS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown surveys status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSurveys), total, page, limit);
  }

  async get(clubId: string, surveysId: string) {
    const row = await this.repo.findById(clubId, surveysId);
    if (!row) {
      throw surveysNotFound(surveysId);
    }
    return toSurveys(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSurveysInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SurveysRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        opensOn: input.opensOn,
        closesOn: input.closesOn,
      });

      await outbox.append(
        createSurveysEvent(
          "created",
          toSurveys(row),
          domainEventMeta(clubId, actorId, "surveys", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSurveys(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    surveysId: string,
    fields: UpdateSurveysInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, surveysId);
    if (!existing) {
      throw surveysNotFound(surveysId);
    }

    if (fields.status !== undefined) {
      if (!SURVEYS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown surveys status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SURVEYS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw surveysInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SurveysRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, surveysId, {
        title: fields.title,
        opensOn: fields.opensOn,
        closesOn: fields.closesOn,
        status: fields.status,
      });
      if (!row) {
        throw surveysNotFound(surveysId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "surveys",
        surveysId,
        correlationId,
      );
      const mapped = toSurveys(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSurveysEvent(
            fields.status as keyof typeof surveysEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSurveysEvent(
          "updated",
          { surveysId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSurveys(updated);
  }

}

export async function getSurveysService(): Promise<SurveysService> {
  return new SurveysService(await getDatabaseClient());
}
