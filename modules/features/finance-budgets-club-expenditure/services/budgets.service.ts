import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BudgetsRepository,
  toBudgets,
} from "../repositories/budgets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  budgetsNotFound,
  budgetsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBudgetsEvent, budgetsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  BUDGETS_STATUSES,
  BUDGETS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BudgetsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBudgetsInput {
  departmentId?: string;
  name: string;
  fiscalYear: string;
  amount: number;
  currency: string;
}

export interface UpdateBudgetsInput {
  departmentId?: string;
  name?: string;
  fiscalYear?: string;
  amount?: number;
  currency?: string;
  status?: string;
}


export class BudgetsService {
  private readonly repo: BudgetsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BudgetsRepository(db);
  }

  async list(clubId: string, query: BudgetsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BUDGETS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown budgets status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    const spent = await this.repo.spentTotals(
      clubId,
      rows.map((row) => row.id),
    );

    return paginatedResult(
      rows.map((row) => ({
        ...toBudgets(row),
        spentAmount: spent[row.id] ?? 0,
      })),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, budgetsId: string) {
    const row = await this.repo.findById(clubId, budgetsId);
    if (!row) {
      throw budgetsNotFound(budgetsId);
    }
    const spent = await this.repo.spentTotals(clubId, [row.id]);
    return { ...toBudgets(row), spentAmount: spent[row.id] ?? 0 };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBudgetsInput,
    correlationId?: string,
  ) {
    const currency = (input.currency ?? "").trim();
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw invalidInput(
        "Budget currency is required and must be a three-letter uppercase ISO code (e.g. GBP)",
        { currency: input.currency ?? null },
      );
    }

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        departmentId: input.departmentId,
        name: input.name,
        fiscalYear: input.fiscalYear,
        amount: input.amount,
        currency,
      });

      await outbox.append(
        createBudgetsEvent(
          "created",
          toBudgets(row),
          domainEventMeta(clubId, actorId, "budgets", row.id, correlationId),
        ),
      );

      // Budgets are created as drafts awaiting sign-off - raise the
      // shared approval so the decision flows through the club-wide
      // approvals inbox.
      await requestDomainApproval(tx, {
        clubId,
        title: `Budget: ${input.name} (${input.fiscalYear})`,
        description: `Amount: ${input.amount} ${currency}`,
        payload: {
          amount: input.amount,
          currency,
          fiscalYear: input.fiscalYear,
        },
        sourceModule: "finance",
        sourceRef: `budget:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toBudgets(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    budgetsId: string,
    fields: UpdateBudgetsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, budgetsId);
    if (!existing) {
      throw budgetsNotFound(budgetsId);
    }

    if (fields.status !== undefined) {
      if (!BUDGETS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown budgets status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BUDGETS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw budgetsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    if (fields.currency !== undefined && !/^[A-Z]{3}$/.test(fields.currency)) {
      throw invalidInput(`Invalid currency code: ${fields.currency}`);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, budgetsId, {
        departmentId: fields.departmentId,
        name: fields.name,
        fiscalYear: fields.fiscalYear,
        amount: fields.amount,
        currency: fields.currency,
        status: fields.status,
      });
      if (!row) {
        throw budgetsNotFound(budgetsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "budgets",
        budgetsId,
        correlationId,
      );
      const mapped = toBudgets(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBudgetsEvent(
            fields.status as keyof typeof budgetsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBudgetsEvent(
          "updated",
          { budgetsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBudgets(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    budgetsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      budgetsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> draft (a rejected budget returns to draft for revision) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    budgetsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      budgetsId,
      "draft",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    budgetsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, budgetsId);
    if (!existing) {
      throw budgetsNotFound(budgetsId);
    }
    if (
      !isValidTransition(
        BUDGETS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw budgetsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, budgetsId, {
        status: targetStatus,
      });
      if (!row) {
        throw budgetsNotFound(budgetsId);
      }

      await outbox.append(
        createBudgetsEvent(
          targetStatus as keyof typeof budgetsEventNames,
          toBudgets(row),
          domainEventMeta(
            clubId,
            actorId,
            "budgets",
            budgetsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "draft") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "finance",
          sourceRef: `budget:${budgetsId}`,
          decision: targetStatus === "approved" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toBudgets(updated);
  }

}

export async function getBudgetsService(): Promise<BudgetsService> {
  return new BudgetsService(await getDatabaseClient());
}
