import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchdayPlansRepository,
  toMatchdayPlans,
} from "../repositories/matchday-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchdayPlansNotFound,
  matchdayPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdayPlansEvent, matchdayPlansEventNames } from "../events/index.ts";
import {
  MATCHDAY_PLANS_STATUSES,
  MATCHDAY_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdayPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMatchdayPlansInput {
  title: string;
  fixtureId?: string;
  startsAt?: string;
}

export interface UpdateMatchdayPlansInput {
  title?: string;
  fixtureId?: string;
  startsAt?: string;
  status?: string;
}


export class MatchdayPlansService {
  private readonly repo: MatchdayPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MatchdayPlansRepository(db);
  }

  async list(clubId: string, query: MatchdayPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown matchday-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdayPlans), total, page, limit);
  }

  async get(clubId: string, matchday_plansId: string) {
    const row = await this.repo.findById(clubId, matchday_plansId);
    if (!row) {
      throw matchdayPlansNotFound(matchday_plansId);
    }
    return toMatchdayPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdayPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        fixtureId: input.fixtureId,
        startsAt: input.startsAt,
      });

      await outbox.append(
        createMatchdayPlansEvent(
          "created",
          toMatchdayPlans(row),
          domainEventMeta(clubId, actorId, "matchday_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMatchdayPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    matchday_plansId: string,
    fields: UpdateMatchdayPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, matchday_plansId);
    if (!existing) {
      throw matchdayPlansNotFound(matchday_plansId);
    }

    if (fields.status !== undefined) {
      if (!MATCHDAY_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown matchday-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MATCHDAY_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw matchdayPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, matchday_plansId, {
        title: fields.title,
        fixtureId: fields.fixtureId,
        startsAt: fields.startsAt,
        status: fields.status,
      });
      if (!row) {
        throw matchdayPlansNotFound(matchday_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "matchday_plans",
        matchday_plansId,
        correlationId,
      );
      const mapped = toMatchdayPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMatchdayPlansEvent(
            fields.status as keyof typeof matchdayPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMatchdayPlansEvent(
          "updated",
          { matchday_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMatchdayPlans(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    matchday_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      matchday_plansId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    matchday_plansId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, matchday_plansId);
    if (!existing) {
      throw matchdayPlansNotFound(matchday_plansId);
    }
    if (
      !isValidTransition(
        MATCHDAY_PLANS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw matchdayPlansInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, matchday_plansId, {
        status: targetStatus,
      });
      if (!row) {
        throw matchdayPlansNotFound(matchday_plansId);
      }

      await outbox.append(
        createMatchdayPlansEvent(
          targetStatus as keyof typeof matchdayPlansEventNames,
          toMatchdayPlans(row),
          domainEventMeta(
            clubId,
            actorId,
            "matchday_plans",
            matchday_plansId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toMatchdayPlans(updated);
  }

}

export async function getMatchdayPlansService(): Promise<MatchdayPlansService> {
  return new MatchdayPlansService(await getDatabaseClient());
}
