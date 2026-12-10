import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OppositionAnalysisRepository,
  toOppositionAnalysis,
} from "../repositories/opposition-analysis.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { oppositionAnalysisNotFound } from "../errors/index.ts";
import { createOppositionAnalysisEvent } from "../events/index.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";

export interface OppositionAnalysisListQuery {
  fixtureId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateOppositionAnalysisInput {
  fixtureId?: string;
  opponent: string;
  summaryRef?: string;
}

export interface UpdateOppositionAnalysisInput {
  fixtureId?: string;
  opponent?: string;
  summaryRef?: string;
}

export class OppositionAnalysisService {
  private readonly analyses: OppositionAnalysisRepository;

  constructor(private readonly db: SqlClient) {
    this.analyses = new OppositionAnalysisRepository(db);
  }

  async list(clubId: string, query: OppositionAnalysisListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.analyses.list(clubId, {
      fixtureId: query.fixtureId,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toOppositionAnalysis), total, page, limit);
  }

  async get(clubId: string, analysisId: string) {
    const row = await this.analyses.findById(clubId, analysisId);
    if (!row) {
      throw oppositionAnalysisNotFound(analysisId);
    }
    return toOppositionAnalysis(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOppositionAnalysisInput,
    correlationId?: string,
  ) {
    const analysis = await this.analyses.create({
      clubId,
      fixtureId: input.fixtureId,
      opponent: input.opponent,
      summaryRef: input.summaryRef,
    });

    await new EventOutboxWriter(this.db).append(
      createOppositionAnalysisEvent(
        "created",
        toOppositionAnalysis(analysis),
        domainEventMeta(clubId, actorId, "opposition_analysis", analysis.id, correlationId),
      ),
    );

    return toOppositionAnalysis(analysis);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    analysisId: string,
    fields: UpdateOppositionAnalysisInput,
    correlationId?: string,
  ) {
    const existing = await this.analyses.findById(clubId, analysisId);
    if (!existing) {
      throw oppositionAnalysisNotFound(analysisId);
    }

    const updated = await this.analyses.update(clubId, analysisId, {
      fixtureId: fields.fixtureId,
      opponent: fields.opponent,
      summaryRef: fields.summaryRef,
    });
    if (!updated) {
      throw oppositionAnalysisNotFound(analysisId);
    }

    await new EventOutboxWriter(this.db).append(
      createOppositionAnalysisEvent(
        "updated",
        { analysisId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "opposition_analysis", analysisId, correlationId),
      ),
    );

    return toOppositionAnalysis(updated);
  }
}

export async function getOppositionAnalysisService(): Promise<OppositionAnalysisService> {
  return new OppositionAnalysisService(await getDatabaseClient());
}
