import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DevelopmentObjectivesRepository,
  toDevelopmentObjectives,
} from "../repositories/development-objectives.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  developmentObjectivesNotFound,
  developmentObjectivesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDevelopmentObjectivesEvent, developmentObjectivesEventNames } from "../events/index.ts";
import {
  DEVELOPMENT_OBJECTIVES_STATUSES,
  DEVELOPMENT_OBJECTIVES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DevelopmentObjectivesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDevelopmentObjectivesInput {
  playerId: string;
  objective: string;
  reviewOn?: string;
}

export interface UpdateDevelopmentObjectivesInput {
  playerId?: string;
  objective?: string;
  reviewOn?: string;
  status?: string;
}


export class DevelopmentObjectivesService {
  private readonly repo: DevelopmentObjectivesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DevelopmentObjectivesRepository(db);
  }

  async list(clubId: string, query: DevelopmentObjectivesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DEVELOPMENT_OBJECTIVES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown development-objectives status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDevelopmentObjectives), total, page, limit);
  }

  async get(clubId: string, development_objectivesId: string) {
    const row = await this.repo.findById(clubId, development_objectivesId);
    if (!row) {
      throw developmentObjectivesNotFound(development_objectivesId);
    }
    return toDevelopmentObjectives(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDevelopmentObjectivesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentObjectivesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        objective: input.objective,
        reviewOn: input.reviewOn,
      });

      await outbox.append(
        createDevelopmentObjectivesEvent(
          "created",
          toDevelopmentObjectives(row),
          domainEventMeta(clubId, actorId, "development_objectives", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDevelopmentObjectives(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    development_objectivesId: string,
    fields: UpdateDevelopmentObjectivesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, development_objectivesId);
    if (!existing) {
      throw developmentObjectivesNotFound(development_objectivesId);
    }

    if (fields.status !== undefined) {
      if (!DEVELOPMENT_OBJECTIVES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown development-objectives status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DEVELOPMENT_OBJECTIVES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw developmentObjectivesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentObjectivesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, development_objectivesId, {
        playerId: fields.playerId,
        objective: fields.objective,
        reviewOn: fields.reviewOn,
        status: fields.status,
      });
      if (!row) {
        throw developmentObjectivesNotFound(development_objectivesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "development_objectives",
        development_objectivesId,
        correlationId,
      );
      const mapped = toDevelopmentObjectives(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDevelopmentObjectivesEvent(
            fields.status as keyof typeof developmentObjectivesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDevelopmentObjectivesEvent(
          "updated",
          { development_objectivesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDevelopmentObjectives(updated);
  }

}

export async function getDevelopmentObjectivesService(): Promise<DevelopmentObjectivesService> {
  return new DevelopmentObjectivesService(await getDatabaseClient());
}
