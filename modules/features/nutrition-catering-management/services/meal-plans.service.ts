import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MealPlansRepository,
  toMealPlans,
} from "../repositories/meal-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  mealPlansNotFound,
  mealPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMealPlansEvent, mealPlansEventNames } from "../events/index.ts";
import {
  MEAL_PLANS_STATUSES,
  MEAL_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MealPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMealPlansInput {
  title: string;
  planDate: string;
  mealType: string;
  audience?: string;
}

export interface UpdateMealPlansInput {
  title?: string;
  planDate?: string;
  mealType?: string;
  audience?: string;
  status?: string;
}


export class MealPlansService {
  private readonly repo: MealPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MealPlansRepository(db);
  }

  async list(clubId: string, query: MealPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MEAL_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown meal-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMealPlans), total, page, limit);
  }

  async get(clubId: string, meal_plansId: string) {
    const row = await this.repo.findById(clubId, meal_plansId);
    if (!row) {
      throw mealPlansNotFound(meal_plansId);
    }
    return toMealPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMealPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MealPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        planDate: input.planDate,
        mealType: input.mealType,
        audience: input.audience,
      });

      await outbox.append(
        createMealPlansEvent(
          "created",
          toMealPlans(row),
          domainEventMeta(clubId, actorId, "meal_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMealPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    meal_plansId: string,
    fields: UpdateMealPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, meal_plansId);
    if (!existing) {
      throw mealPlansNotFound(meal_plansId);
    }

    if (fields.status !== undefined) {
      if (!MEAL_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown meal-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MEAL_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw mealPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MealPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, meal_plansId, {
        title: fields.title,
        planDate: fields.planDate,
        mealType: fields.mealType,
        audience: fields.audience,
        status: fields.status,
      });
      if (!row) {
        throw mealPlansNotFound(meal_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "meal_plans",
        meal_plansId,
        correlationId,
      );
      const mapped = toMealPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMealPlansEvent(
            fields.status as keyof typeof mealPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMealPlansEvent(
          "updated",
          { meal_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMealPlans(updated);
  }

}

export async function getMealPlansService(): Promise<MealPlansService> {
  return new MealPlansService(await getDatabaseClient());
}
