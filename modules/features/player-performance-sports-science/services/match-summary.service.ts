import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchSummaryRepository,
  toMatchSummary,
} from "../repositories/match-summary.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { matchSummaryNotFound } from "../errors/index.ts";
import { createMatchSummaryEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchSummaryListQuery {
  fixtureId?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchSummaryInput {
  fixtureId: string;
  playerId: string;
  summaryRef?: string;
}

export interface UpdateMatchSummaryInput {
  fixtureId?: string;
  playerId?: string;
  summaryRef?: string;
}

/**
 * Stores authorised match-performance summaries produced by
 * dedicated sports-science systems. The module keeps the
 * reference (summaryRef) rather than recomputing metrics.
 */
export class MatchSummaryService {
  private readonly summaries: MatchSummaryRepository;

  constructor(private readonly db: SqlClient) {
    this.summaries = new MatchSummaryRepository(db);
  }

  async list(clubId: string, query: MatchSummaryListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.summaries.list(clubId, {
      fixtureId: query.fixtureId,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchSummary), total, page, limit);
  }

  async get(clubId: string, summaryId: string) {
    const row = await this.summaries.findById(clubId, summaryId);
    if (!row) {
      throw matchSummaryNotFound(summaryId);
    }
    return toMatchSummary(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchSummaryInput,
    correlationId?: string,
  ) {
    const summary = await this.summaries.create({
      clubId,
      fixtureId: input.fixtureId,
      playerId: input.playerId,
      summaryRef: input.summaryRef,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchSummaryEvent(
        "created",
        toMatchSummary(summary),
        domainEventMeta(clubId, actorId, "match_summary", summary.id, correlationId),
      ),
    );

    return toMatchSummary(summary);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    summaryId: string,
    fields: UpdateMatchSummaryInput,
  ) {
    const existing = await this.summaries.findById(clubId, summaryId);
    if (!existing) {
      throw matchSummaryNotFound(summaryId);
    }

    const updated = await this.summaries.update(clubId, summaryId, {
      fixtureId: fields.fixtureId,
      playerId: fields.playerId,
      summaryRef: fields.summaryRef,
    });
    if (!updated) {
      throw matchSummaryNotFound(summaryId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchSummaryEvent(
        "updated",
        { summaryId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "match_summary", summaryId),
      ),
    );

    return toMatchSummary(updated);
  }
}

export async function getMatchSummaryService(): Promise<MatchSummaryService> {
  return new MatchSummaryService(await getDatabaseClient());
}
