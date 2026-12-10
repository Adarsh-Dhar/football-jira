import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SuggestionsRepository,
  toSuggestions,
} from "../repositories/suggestions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  suggestionsNotFound,
  suggestionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSuggestionsEvent, suggestionsEventNames } from "../events/index.ts";
import {
  SUGGESTIONS_STATUSES,
  SUGGESTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SuggestionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSuggestionsInput {
  title: string;
  agentId?: string;
  rationale?: string;
  decidedById?: string;
  decidedAt?: string;
}

export interface UpdateSuggestionsInput {
  title?: string;
  agentId?: string;
  rationale?: string;
  decidedById?: string;
  decidedAt?: string;
  status?: string;
}


export class SuggestionsService {
  private readonly repo: SuggestionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SuggestionsRepository(db);
  }

  async list(clubId: string, query: SuggestionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SUGGESTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown suggestions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSuggestions), total, page, limit);
  }

  async get(clubId: string, suggestionsId: string) {
    const row = await this.repo.findById(clubId, suggestionsId);
    if (!row) {
      throw suggestionsNotFound(suggestionsId);
    }
    return toSuggestions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSuggestionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        agentId: input.agentId,
        rationale: input.rationale,
        decidedById: input.decidedById,
        decidedAt: input.decidedAt,
      });

      await outbox.append(
        createSuggestionsEvent(
          "created",
          toSuggestions(row),
          domainEventMeta(clubId, actorId, "suggestions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSuggestions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    fields: UpdateSuggestionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, suggestionsId);
    if (!existing) {
      throw suggestionsNotFound(suggestionsId);
    }

    if (fields.status !== undefined) {
      if (!SUGGESTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown suggestions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SUGGESTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw suggestionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, suggestionsId, {
        title: fields.title,
        agentId: fields.agentId,
        rationale: fields.rationale,
        decidedById: fields.decidedById,
        decidedAt: fields.decidedAt,
        status: fields.status,
      });
      if (!row) {
        throw suggestionsNotFound(suggestionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suggestions",
        suggestionsId,
        correlationId,
      );
      const mapped = toSuggestions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSuggestionsEvent(
            fields.status as keyof typeof suggestionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSuggestionsEvent(
          "updated",
          { suggestionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSuggestions(updated);
  }
  /** accept -> rejected */
  async accept(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      suggestionsId,
      "rejected",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      suggestionsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, suggestionsId);
    if (!existing) {
      throw suggestionsNotFound(suggestionsId);
    }
    if (
      !isValidTransition(
        SUGGESTIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw suggestionsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, suggestionsId, {
        status: targetStatus,
      });
      if (!row) {
        throw suggestionsNotFound(suggestionsId);
      }

      await outbox.append(
        createSuggestionsEvent(
          targetStatus as keyof typeof suggestionsEventNames,
          toSuggestions(row),
          domainEventMeta(
            clubId,
            actorId,
            "suggestions",
            suggestionsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSuggestions(updated);
  }

}

export async function getSuggestionsService(): Promise<SuggestionsService> {
  return new SuggestionsService(await getDatabaseClient());
}
