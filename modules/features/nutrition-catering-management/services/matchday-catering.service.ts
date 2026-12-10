import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchdayCateringRepository,
  toMatchdayCatering,
} from "../repositories/matchday-catering.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchdayCateringNotFound,
  matchdayCateringInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdayCateringEvent, matchdayCateringEventNames } from "../events/index.ts";
import {
  MATCHDAY_CATERING_STATUSES,
  MATCHDAY_CATERING_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdayCateringListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMatchdayCateringInput {
  fixtureId: string;
  mealType: string;
  servingTime?: string;
}

export interface UpdateMatchdayCateringInput {
  fixtureId?: string;
  mealType?: string;
  servingTime?: string;
  status?: string;
}


export class MatchdayCateringService {
  private readonly repo: MatchdayCateringRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MatchdayCateringRepository(db);
  }

  async list(clubId: string, query: MatchdayCateringListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_CATERING_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown matchday-catering status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdayCatering), total, page, limit);
  }

  async get(clubId: string, matchday_cateringId: string) {
    const row = await this.repo.findById(clubId, matchday_cateringId);
    if (!row) {
      throw matchdayCateringNotFound(matchday_cateringId);
    }
    return toMatchdayCatering(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdayCateringInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayCateringRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        mealType: input.mealType,
        servingTime: input.servingTime,
      });

      await outbox.append(
        createMatchdayCateringEvent(
          "created",
          toMatchdayCatering(row),
          domainEventMeta(clubId, actorId, "matchday_catering", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMatchdayCatering(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    matchday_cateringId: string,
    fields: UpdateMatchdayCateringInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, matchday_cateringId);
    if (!existing) {
      throw matchdayCateringNotFound(matchday_cateringId);
    }

    if (fields.status !== undefined) {
      if (!MATCHDAY_CATERING_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown matchday-catering status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MATCHDAY_CATERING_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw matchdayCateringInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayCateringRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, matchday_cateringId, {
        fixtureId: fields.fixtureId,
        mealType: fields.mealType,
        servingTime: fields.servingTime,
        status: fields.status,
      });
      if (!row) {
        throw matchdayCateringNotFound(matchday_cateringId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "matchday_catering",
        matchday_cateringId,
        correlationId,
      );
      const mapped = toMatchdayCatering(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMatchdayCateringEvent(
            fields.status as keyof typeof matchdayCateringEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMatchdayCateringEvent(
          "updated",
          { matchday_cateringId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMatchdayCatering(updated);
  }

}

export async function getMatchdayCateringService(): Promise<MatchdayCateringService> {
  return new MatchdayCateringService(await getDatabaseClient());
}
