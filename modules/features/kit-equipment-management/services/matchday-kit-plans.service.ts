import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchdayKitPlansRepository,
  toMatchdayKitPlans,
} from "../repositories/matchday-kit-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchdayKitPlansNotFound,
  matchdayKitPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdayKitPlansEvent, matchdayKitPlansEventNames } from "../events/index.ts";
import {
  MATCHDAY_KIT_PLANS_STATUSES,
  MATCHDAY_KIT_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdayKitPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMatchdayKitPlansInput {
  fixtureId: string;
  kitType: string;
  notes?: string;
}

export interface UpdateMatchdayKitPlansInput {
  fixtureId?: string;
  kitType?: string;
  notes?: string;
  status?: string;
}


export class MatchdayKitPlansService {
  private readonly repo: MatchdayKitPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MatchdayKitPlansRepository(db);
  }

  async list(clubId: string, query: MatchdayKitPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_KIT_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown matchday-kit-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdayKitPlans), total, page, limit);
  }

  async get(clubId: string, matchday_kit_plansId: string) {
    const row = await this.repo.findById(clubId, matchday_kit_plansId);
    if (!row) {
      throw matchdayKitPlansNotFound(matchday_kit_plansId);
    }
    return toMatchdayKitPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdayKitPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayKitPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        kitType: input.kitType,
        notes: input.notes,
      });

      await outbox.append(
        createMatchdayKitPlansEvent(
          "created",
          toMatchdayKitPlans(row),
          domainEventMeta(clubId, actorId, "matchday_kit_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMatchdayKitPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    matchday_kit_plansId: string,
    fields: UpdateMatchdayKitPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, matchday_kit_plansId);
    if (!existing) {
      throw matchdayKitPlansNotFound(matchday_kit_plansId);
    }

    if (fields.status !== undefined) {
      if (!MATCHDAY_KIT_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown matchday-kit-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MATCHDAY_KIT_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw matchdayKitPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayKitPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, matchday_kit_plansId, {
        fixtureId: fields.fixtureId,
        kitType: fields.kitType,
        notes: fields.notes,
        status: fields.status,
      });
      if (!row) {
        throw matchdayKitPlansNotFound(matchday_kit_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "matchday_kit_plans",
        matchday_kit_plansId,
        correlationId,
      );
      const mapped = toMatchdayKitPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMatchdayKitPlansEvent(
            fields.status as keyof typeof matchdayKitPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMatchdayKitPlansEvent(
          "updated",
          { matchday_kit_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMatchdayKitPlans(updated);
  }

}

export async function getMatchdayKitPlansService(): Promise<MatchdayKitPlansService> {
  return new MatchdayKitPlansService(await getDatabaseClient());
}
