import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PurchaseRequestsRepository,
  toPurchaseRequests,
} from "../repositories/purchase-requests.repository.ts";
import { BudgetsRepository } from "../repositories/budgets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  purchaseRequestsNotFound,
  purchaseRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPurchaseRequestsEvent, purchaseRequestsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  PURCHASE_REQUESTS_STATUSES,
  PURCHASE_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PurchaseRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePurchaseRequestsInput {
  title: string;
  amount: number;
  requesterId?: string;
  budgetId?: string;
  currency?: string;
}

export interface UpdatePurchaseRequestsInput {
  title?: string;
  amount?: number;
  requesterId?: string;
  budgetId?: string;
  currency?: string;
  status?: string;
}


export class PurchaseRequestsService {
  private readonly repo: PurchaseRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PurchaseRequestsRepository(db);
  }

  async list(clubId: string, query: PurchaseRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PURCHASE_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown purchase-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPurchaseRequests), total, page, limit);
  }

  async get(clubId: string, purchase_requestsId: string) {
    const row = await this.repo.findById(clubId, purchase_requestsId);
    if (!row) {
      throw purchaseRequestsNotFound(purchase_requestsId);
    }
    return toPurchaseRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePurchaseRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PurchaseRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const currency = await this.resolveCurrency(
        tx,
        clubId,
        input.budgetId,
        input.currency,
      );
      const row = await repo.create({
        clubId,
        title: input.title,
        amount: input.amount,
        requesterId: input.requesterId,
        budgetId: input.budgetId,
        currency: currency ?? undefined,
      });

      await outbox.append(
        createPurchaseRequestsEvent(
          "created",
          toPurchaseRequests(row),
          domainEventMeta(clubId, actorId, "purchase_requests", row.id, correlationId),
        ),
      );

      // Purchase requests enter 'submitted' - raise the shared
      // approval so the decision flows through the club-wide
      // approvals inbox (and back here via the back-write consumer).
      await requestDomainApproval(tx, {
        clubId,
        title: `Purchase request: ${input.title}`,
        description: `Amount: ${input.amount}`,
        payload: { amount: input.amount, budgetId: input.budgetId ?? null },
        sourceModule: "finance",
        sourceRef: `purchase_request:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toPurchaseRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    purchase_requestsId: string,
    fields: UpdatePurchaseRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, purchase_requestsId);
    if (!existing) {
      throw purchaseRequestsNotFound(purchase_requestsId);
    }

    if (fields.status !== undefined) {
      if (!PURCHASE_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown purchase-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PURCHASE_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw purchaseRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PurchaseRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Re-validate the currency whenever the budget link or the
      // currency itself changes: a request must always resolve to a
      // currency, either explicitly or through its budget.
      let currency: string | undefined;
      if (fields.currency !== undefined || fields.budgetId !== undefined) {
        const nextBudgetId =
          fields.budgetId !== undefined ? fields.budgetId : existing.budget_id;
        const nextCurrency =
          fields.currency !== undefined ? fields.currency : existing.currency;
        currency =
          (await this.resolveCurrency(
            tx,
            clubId,
            nextBudgetId ?? undefined,
            nextCurrency ?? undefined,
          )) ?? undefined;
      }

      const row = await repo.update(clubId, purchase_requestsId, {
        title: fields.title,
        amount: fields.amount,
        requesterId: fields.requesterId,
        budgetId: fields.budgetId,
        currency,
        status: fields.status,
      });
      if (!row) {
        throw purchaseRequestsNotFound(purchase_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "purchase_requests",
        purchase_requestsId,
        correlationId,
      );
      const mapped = toPurchaseRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPurchaseRequestsEvent(
            fields.status as keyof typeof purchaseRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPurchaseRequestsEvent(
          "updated",
          { purchase_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPurchaseRequests(updated);
  }

  /**
   * Resolve the currency a purchase request is denominated in. A
   * request linked to a budget inherits (and must not contradict)
   * the budget's currency; an unlinked request must carry an
   * explicit currency so its amount can never be summed into an
   * unknown-currency bucket.
   */
  private async resolveCurrency(
    db: SqlClient,
    clubId: string,
    budgetId: string | undefined,
    currency: string | undefined,
  ): Promise<string | null> {
    let code = currency?.trim() || null;
    if (code !== null && !/^[A-Z]{3}$/.test(code)) {
      throw invalidInput(
        "Purchase request currency must be a three-letter uppercase ISO code (e.g. GBP)",
        { currency },
      );
    }

    if (budgetId) {
      const budget = await new BudgetsRepository(db).findById(clubId, budgetId);
      if (!budget) {
        throw invalidInput(`Unknown budget: ${budgetId}`, { budgetId });
      }
      const budgetCurrency = budget.currency
        ? String(budget.currency).trim().toUpperCase()
        : null;
      if (
        code !== null &&
        budgetCurrency !== null &&
        code !== budgetCurrency
      ) {
        throw invalidInput(
          `Purchase request currency ${code} does not match budget currency ${budgetCurrency}`,
          { budgetId, currency: code, budgetCurrency },
        );
      }
      code = code ?? budgetCurrency;
    }

    if (code === null) {
      throw invalidInput(
        "Purchase request requires an explicit currency or a linked budget",
      );
    }
    return code;
  }

  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    purchase_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      purchase_requestsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    purchase_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      purchase_requestsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    purchase_requestsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, purchase_requestsId);
    if (!existing) {
      throw purchaseRequestsNotFound(purchase_requestsId);
    }
    if (
      !isValidTransition(
        PURCHASE_REQUESTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw purchaseRequestsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PurchaseRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, purchase_requestsId, {
        status: targetStatus,
      });
      if (!row) {
        throw purchaseRequestsNotFound(purchase_requestsId);
      }

      await outbox.append(
        createPurchaseRequestsEvent(
          targetStatus as keyof typeof purchaseRequestsEventNames,
          toPurchaseRequests(row),
          domainEventMeta(
            clubId,
            actorId,
            "purchase_requests",
            purchase_requestsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "rejected") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "finance",
          sourceRef: `purchase_request:${purchase_requestsId}`,
          decision: targetStatus,
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toPurchaseRequests(updated);
  }

}

export async function getPurchaseRequestsService(): Promise<PurchaseRequestsService> {
  return new PurchaseRequestsService(await getDatabaseClient());
}
