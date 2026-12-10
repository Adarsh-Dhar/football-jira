import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TravelSafetyPlansRepository,
  toTravelSafetyPlans,
} from "../repositories/travel-safety-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  travelSafetyPlansNotFound,
  travelSafetyPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTravelSafetyPlansEvent, travelSafetyPlansEventNames } from "../events/index.ts";
import {
  TRAVEL_SAFETY_PLANS_STATUSES,
  TRAVEL_SAFETY_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TravelSafetyPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTravelSafetyPlansInput {
  tripId: string;
  planRef?: string;
}

export interface UpdateTravelSafetyPlansInput {
  tripId?: string;
  planRef?: string;
  status?: string;
}


export class TravelSafetyPlansService {
  private readonly repo: TravelSafetyPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TravelSafetyPlansRepository(db);
  }

  async list(clubId: string, query: TravelSafetyPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAVEL_SAFETY_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown travel-safety-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTravelSafetyPlans), total, page, limit);
  }

  async get(clubId: string, travel_safety_plansId: string) {
    const row = await this.repo.findById(clubId, travel_safety_plansId);
    if (!row) {
      throw travelSafetyPlansNotFound(travel_safety_plansId);
    }
    return toTravelSafetyPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTravelSafetyPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TravelSafetyPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        planRef: input.planRef,
      });

      await outbox.append(
        createTravelSafetyPlansEvent(
          "created",
          toTravelSafetyPlans(row),
          domainEventMeta(clubId, actorId, "travel_safety_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTravelSafetyPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    travel_safety_plansId: string,
    fields: UpdateTravelSafetyPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, travel_safety_plansId);
    if (!existing) {
      throw travelSafetyPlansNotFound(travel_safety_plansId);
    }

    if (fields.status !== undefined) {
      if (!TRAVEL_SAFETY_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown travel-safety-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRAVEL_SAFETY_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw travelSafetyPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TravelSafetyPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, travel_safety_plansId, {
        tripId: fields.tripId,
        planRef: fields.planRef,
        status: fields.status,
      });
      if (!row) {
        throw travelSafetyPlansNotFound(travel_safety_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "travel_safety_plans",
        travel_safety_plansId,
        correlationId,
      );
      const mapped = toTravelSafetyPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTravelSafetyPlansEvent(
            fields.status as keyof typeof travelSafetyPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTravelSafetyPlansEvent(
          "updated",
          { travel_safety_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTravelSafetyPlans(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    travel_safety_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      travel_safety_plansId,
      "approved",
      correlationId,
    );
  }
  /** reject -> approved */
  async reject(
    clubId: string,
    actorId: string | undefined,
    travel_safety_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      travel_safety_plansId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    travel_safety_plansId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, travel_safety_plansId);
    if (!existing) {
      throw travelSafetyPlansNotFound(travel_safety_plansId);
    }
    if (
      !isValidTransition(
        TRAVEL_SAFETY_PLANS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw travelSafetyPlansInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TravelSafetyPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, travel_safety_plansId, {
        status: targetStatus,
      });
      if (!row) {
        throw travelSafetyPlansNotFound(travel_safety_plansId);
      }

      await outbox.append(
        createTravelSafetyPlansEvent(
          targetStatus as keyof typeof travelSafetyPlansEventNames,
          toTravelSafetyPlans(row),
          domainEventMeta(
            clubId,
            actorId,
            "travel_safety_plans",
            travel_safety_plansId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toTravelSafetyPlans(updated);
  }

}

export async function getTravelSafetyPlansService(): Promise<TravelSafetyPlansService> {
  return new TravelSafetyPlansService(await getDatabaseClient());
}
