import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DinnerPlansRepository,
  toDinnerPlans,
} from "../repositories/dinner-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  dinnerPlansNotFound,
  dinnerPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDinnerPlansEvent, dinnerPlansEventNames } from "../events/index.ts";
import {
  DINNER_PLANS_STATUSES,
  DINNER_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DinnerPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDinnerPlansInput {
  eventId: string;
  restaurant: string;
  reservationRef?: string;
  seating?: string;
  menu?: string;
}

export interface UpdateDinnerPlansInput {
  eventId?: string;
  restaurant?: string;
  reservationRef?: string;
  seating?: string;
  menu?: string;
  status?: string;
}


export class DinnerPlansService {
  private readonly repo: DinnerPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DinnerPlansRepository(db);
  }

  async list(clubId: string, query: DinnerPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DINNER_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown dinner-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDinnerPlans), total, page, limit);
  }

  async get(clubId: string, dinner_plansId: string) {
    const row = await this.repo.findById(clubId, dinner_plansId);
    if (!row) {
      throw dinnerPlansNotFound(dinner_plansId);
    }
    return toDinnerPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDinnerPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DinnerPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        restaurant: input.restaurant,
        reservationRef: input.reservationRef,
        seating: input.seating,
        menu: input.menu,
      });

      await outbox.append(
        createDinnerPlansEvent(
          "created",
          toDinnerPlans(row),
          domainEventMeta(clubId, actorId, "dinner_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDinnerPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    dinner_plansId: string,
    fields: UpdateDinnerPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, dinner_plansId);
    if (!existing) {
      throw dinnerPlansNotFound(dinner_plansId);
    }

    if (fields.status !== undefined) {
      if (!DINNER_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown dinner-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DINNER_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw dinnerPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DinnerPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, dinner_plansId, {
        eventId: fields.eventId,
        restaurant: fields.restaurant,
        reservationRef: fields.reservationRef,
        seating: fields.seating,
        menu: fields.menu,
        status: fields.status,
      });
      if (!row) {
        throw dinnerPlansNotFound(dinner_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "dinner_plans",
        dinner_plansId,
        correlationId,
      );
      const mapped = toDinnerPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDinnerPlansEvent(
            fields.status as keyof typeof dinnerPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDinnerPlansEvent(
          "updated",
          { dinner_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDinnerPlans(updated);
  }

}

export async function getDinnerPlansService(): Promise<DinnerPlansService> {
  return new DinnerPlansService(await getDatabaseClient());
}
