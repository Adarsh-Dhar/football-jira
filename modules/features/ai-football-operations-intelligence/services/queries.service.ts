import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  QueriesRepository,
  toQueries,
} from "../repositories/queries.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  generateGeminiText,
  isGeminiConfigured,
} from "../integrations/gemini.ts";
import { buildClubContext } from "./club-context.ts";
import {
  queriesNotFound,
  queriesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createQueriesEvent, queriesEventNames } from "../events/index.ts";
import {
  QUERIES_STATUSES,
  QUERIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface QueriesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateQueriesInput {
  title: string;
  userId?: string;
  agentId?: string;
  question?: string;
  answer?: string;
}

export interface UpdateQueriesInput {
  title?: string;
  userId?: string;
  agentId?: string;
  question?: string;
  answer?: string;
  status?: string;
}


export class QueriesService {
  private readonly repo: QueriesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new QueriesRepository(db);
  }

  async list(clubId: string, query: QueriesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !QUERIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown queries status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toQueries), total, page, limit);
  }

  async get(clubId: string, queriesId: string) {
    const row = await this.repo.findById(clubId, queriesId);
    if (!row) {
      throw queriesNotFound(queriesId);
    }
    return toQueries(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateQueriesInput,
    correlationId?: string,
  ) {
    // Answer generation runs outside the DB transaction: it is an
    // external HTTP call and must not hold row locks. The prompt is
    // grounded in club operational context (squad counts, fixtures,
    // finance totals, workload, injury counts) - never medical,
    // welfare or personal detail.
    let answer = input.answer;
    let status: string | undefined;
    if (!answer && input.question) {
      if (!isGeminiConfigured()) {
        answer =
          "The AI provider is not configured on this deployment " +
          "(GEMINI_API_KEY is missing), so the question was recorded " +
          "but could not be answered automatically.";
      } else {
        try {
          const context = await buildClubContext(this.db, clubId);
          answer = await generateGeminiText(input.question, context);
          status = "answered";
        } catch (error) {
          throw new HttpError(502, "AI provider request failed", {
            code: "ai_provider_error",
            cause: error,
          });
        }
      }
    }

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new QueriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        userId: input.userId,
        agentId: input.agentId,
        question: input.question,
        answer,
        status,
      });

      await outbox.append(
        createQueriesEvent(
          "created",
          toQueries(row),
          domainEventMeta(clubId, actorId, "queries", row.id, correlationId),
        ),
      );
      return row;
    });

    return toQueries(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    queriesId: string,
    fields: UpdateQueriesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, queriesId);
    if (!existing) {
      throw queriesNotFound(queriesId);
    }

    if (fields.status !== undefined) {
      if (!QUERIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown queries status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          QUERIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw queriesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new QueriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, queriesId, {
        title: fields.title,
        userId: fields.userId,
        agentId: fields.agentId,
        question: fields.question,
        answer: fields.answer,
        status: fields.status,
      });
      if (!row) {
        throw queriesNotFound(queriesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "queries",
        queriesId,
        correlationId,
      );
      const mapped = toQueries(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createQueriesEvent(
            fields.status as keyof typeof queriesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createQueriesEvent(
          "updated",
          { queriesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toQueries(updated);
  }

}

export async function getQueriesService(): Promise<QueriesService> {
  return new QueriesService(await getDatabaseClient());
}
