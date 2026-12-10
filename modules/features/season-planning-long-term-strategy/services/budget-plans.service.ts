import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BudgetPlansRepository,
  toBudgetPlans,
} from "../repositories/budget-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  budgetPlansNotFound,
  budgetPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBudgetPlansEvent, budgetPlansEventNames } from "../events/index.ts";
import {
  BUDGET_PLANS_STATUSES,
  BUDGET_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BudgetPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBudgetPlansInput {
  title: string;
  seasonId?: string;
  departmentId?: string;
  amount?: number;
}

export interface UpdateBudgetPlansInput {
  title?: string;
  seasonId?: string;
  departmentId?: string;
  amount?: number;
  status?: string;
}


export class BudgetPlansService {
  private readonly repo: BudgetPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BudgetPlansRepository(db);
  }

  async list(clubId: string, query: BudgetPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BUDGET_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown budget-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBudgetPlans), total, page, limit);
  }

  async get(clubId: string, budget_plansId: string) {
    const row = await this.repo.findById(clubId, budget_plansId);
    if (!row) {
      throw budgetPlansNotFound(budget_plansId);
    }
    return toBudgetPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBudgetPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        departmentId: input.departmentId,
        amount: input.amount,
      });

      await outbox.append(
        createBudgetPlansEvent(
          "created",
          toBudgetPlans(row),
          domainEventMeta(clubId, actorId, "budget_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBudgetPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    budget_plansId: string,
    fields: UpdateBudgetPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, budget_plansId);
    if (!existing) {
      throw budgetPlansNotFound(budget_plansId);
    }

    if (fields.status !== undefined) {
      if (!BUDGET_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown budget-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BUDGET_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw budgetPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, budget_plansId, {
        title: fields.title,
        seasonId: fields.seasonId,
        departmentId: fields.departmentId,
        amount: fields.amount,
        status: fields.status,
      });
      if (!row) {
        throw budgetPlansNotFound(budget_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "budget_plans",
        budget_plansId,
        correlationId,
      );
      const mapped = toBudgetPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBudgetPlansEvent(
            fields.status as keyof typeof budgetPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBudgetPlansEvent(
          "updated",
          { budget_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBudgetPlans(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    budget_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      budget_plansId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    budget_plansId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, budget_plansId);
    if (!existing) {
      throw budgetPlansNotFound(budget_plansId);
    }
    if (
      !isValidTransition(
        BUDGET_PLANS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw budgetPlansInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, budget_plansId, {
        status: targetStatus,
      });
      if (!row) {
        throw budgetPlansNotFound(budget_plansId);
      }

      await outbox.append(
        createBudgetPlansEvent(
          targetStatus as keyof typeof budgetPlansEventNames,
          toBudgetPlans(row),
          domainEventMeta(
            clubId,
            actorId,
            "budget_plans",
            budget_plansId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toBudgetPlans(updated);
  }

}

export async function getBudgetPlansService(): Promise<BudgetPlansService> {
  return new BudgetPlansService(await getDatabaseClient());
}
