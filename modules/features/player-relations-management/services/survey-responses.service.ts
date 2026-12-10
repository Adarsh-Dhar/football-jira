import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SurveyResponsesRepository,
  toSurveyResponses,
} from "../repositories/survey-responses.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  surveyResponsesNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSurveyResponsesEvent, surveyResponsesEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface SurveyResponsesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSurveyResponsesInput {
  surveyId: string;
  responses?: string;
}

export interface UpdateSurveyResponsesInput {
  surveyId?: string;
  responses?: string;
}


export class SurveyResponsesService {
  private readonly repo: SurveyResponsesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SurveyResponsesRepository(db);
  }

  async list(clubId: string, query: SurveyResponsesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toSurveyResponses), total, page, limit);
  }

  async get(clubId: string, survey_responsesId: string) {
    const row = await this.repo.findById(clubId, survey_responsesId);
    if (!row) {
      throw surveyResponsesNotFound(survey_responsesId);
    }
    return toSurveyResponses(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSurveyResponsesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SurveyResponsesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        surveyId: input.surveyId,
        responses: input.responses,
      });

      await outbox.append(
        createSurveyResponsesEvent(
          "created",
          toSurveyResponses(row),
          domainEventMeta(clubId, actorId, "survey_responses", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSurveyResponses(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    survey_responsesId: string,
    fields: UpdateSurveyResponsesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, survey_responsesId);
    if (!existing) {
      throw surveyResponsesNotFound(survey_responsesId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SurveyResponsesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, survey_responsesId, {
        surveyId: fields.surveyId,
        responses: fields.responses,
      });
      if (!row) {
        throw surveyResponsesNotFound(survey_responsesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "survey_responses",
        survey_responsesId,
        correlationId,
      );
      const mapped = toSurveyResponses(row);



      await outbox.append(
        createSurveyResponsesEvent(
          "updated",
          { survey_responsesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSurveyResponses(updated);
  }

}

export async function getSurveyResponsesService(): Promise<SurveyResponsesService> {
  return new SurveyResponsesService(await getDatabaseClient());
}
