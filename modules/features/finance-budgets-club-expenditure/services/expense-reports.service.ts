import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpenseReportsRepository,
  toExpenseReports,
} from "../repositories/expense-reports.repository.ts";
import { ReimbursementsRepository } from "../repositories/reimbursements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  expenseReportsNotFound,
  expenseReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExpenseReportsEvent, expenseReportsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  EXPENSE_REPORTS_STATUSES,
  EXPENSE_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ExpenseReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExpenseReportsInput {
  submitterId: string;
  title: string;
  total?: number;
  currency: string;
}

export interface UpdateExpenseReportsInput {
  submitterId?: string;
  title?: string;
  total?: number;
  currency?: string;
  status?: string;
}

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function assertValidCurrency(currency: string | undefined): void {
  if (currency !== undefined && !CURRENCY_PATTERN.test(currency)) {
    throw invalidInput(`Invalid currency code: ${currency}`);
  }
}


export class ExpenseReportsService {
  private readonly repo: ExpenseReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExpenseReportsRepository(db);
  }

  async list(clubId: string, query: ExpenseReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EXPENSE_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown expense-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toExpenseReports), total, page, limit);
  }

  async get(clubId: string, expense_reportsId: string) {
    const row = await this.repo.findById(clubId, expense_reportsId);
    if (!row) {
      throw expenseReportsNotFound(expense_reportsId);
    }
    return toExpenseReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExpenseReportsInput,
    correlationId?: string,
  ) {
    if (!input.currency) {
      throw invalidInput("Expense report currency is required");
    }
    assertValidCurrency(input.currency);
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExpenseReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        submitterId: input.submitterId,
        title: input.title,
        total: input.total,
        currency: input.currency,
      });

      await outbox.append(
        createExpenseReportsEvent(
          "created",
          toExpenseReports(row),
          domainEventMeta(clubId, actorId, "expense_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toExpenseReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    expense_reportsId: string,
    fields: UpdateExpenseReportsInput,
    correlationId?: string,
  ) {
    assertValidCurrency(fields.currency);

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExpenseReportsRepository(tx);
      const reimbursements = new ReimbursementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Lock the report row for the whole read-check-write. The
      // reimbursement ledger takes the same row lock, so a payment
      // can never commit between these guard checks and the update.
      const existing = await repo.findByIdForUpdate(
        clubId,
        expense_reportsId,
      );
      if (!existing) {
        throw expenseReportsNotFound(expense_reportsId);
      }

      // Once reimbursements exist the currency is fixed - changing it
      // would silently re-denominate recorded payments.
      if (
        fields.currency !== undefined &&
        fields.currency !== existing.currency
      ) {
        const recorded = await reimbursements.recordedCount(
          clubId,
          expense_reportsId,
        );
        if (recorded > 0) {
          throw invalidInput(
            "Expense report currency cannot be changed after reimbursements have been recorded",
          );
        }
      }

      // The report total can never drop below what has already been
      // reimbursed - that would leave recorded payments exceeding
      // the claim they settle.
      if (fields.total !== undefined) {
        const paidTotal = await reimbursements.recordedTotal(
          clubId,
          expense_reportsId,
        );
        if (Number(fields.total) < paidTotal) {
          throw invalidInput(
            "Expense report total cannot be reduced below the amount already reimbursed",
            {
              expense_reportsId,
              total: fields.total,
              reimbursed: paidTotal,
            },
          );
        }
      }

      if (fields.status !== undefined) {
        if (!EXPENSE_REPORTS_STATUSES.includes(fields.status as never)) {
          throw invalidInput(`Unknown expense-reports status: ${fields.status}`);
        }
        if (
          !isValidTransition(
            EXPENSE_REPORTS_STATUS_TRANSITIONS,
            existing.status,
            fields.status,
          )
        ) {
          throw expenseReportsInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
        // A report cannot move past draft without a currency -
        // reimbursements would have nothing to denominate in.
        const effectiveCurrency = fields.currency ?? existing.currency;
        if (
          ["submitted", "approved", "reimbursed"].includes(fields.status) &&
          !effectiveCurrency
        ) {
          throw invalidInput(
            "Expense report currency must be assigned before submission",
          );
        }
      }

      const row = await repo.update(clubId, expense_reportsId, {
        submitterId: fields.submitterId,
        title: fields.title,
        total: fields.total,
        currency: fields.currency,
        status: fields.status,
      });
      if (!row) {
        throw expenseReportsNotFound(expense_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "expense_reports",
        expense_reportsId,
        correlationId,
      );
      const mapped = toExpenseReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createExpenseReportsEvent(
            fields.status as keyof typeof expenseReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        if (fields.status === "submitted") {
          await requestDomainApproval(tx, {
            clubId,
            title: `Expense report: ${mapped.title ?? expense_reportsId}`,
            description: mapped.total != null ? `Total: ${mapped.total}` : undefined,
            payload: { total: mapped.total ?? null },
            sourceModule: "finance",
            sourceRef: `expense_report:${expense_reportsId}`,
            requestedByUserId: actorId,
          });
        }
        return row;
      }


      await outbox.append(
        createExpenseReportsEvent(
          "updated",
          { expense_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExpenseReports(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    expense_reportsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      expense_reportsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> draft (returned for revision) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    expense_reportsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      expense_reportsId,
      "draft",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    expense_reportsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, expense_reportsId);
    if (!existing) {
      throw expenseReportsNotFound(expense_reportsId);
    }
    if (
      !isValidTransition(
        EXPENSE_REPORTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw expenseReportsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }
    if (["approved", "reimbursed"].includes(targetStatus) && !existing.currency) {
      throw invalidInput(
        "Expense report currency must be assigned before approval",
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExpenseReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, expense_reportsId, {
        status: targetStatus,
      });
      if (!row) {
        throw expenseReportsNotFound(expense_reportsId);
      }

      await outbox.append(
        createExpenseReportsEvent(
          targetStatus as keyof typeof expenseReportsEventNames,
          toExpenseReports(row),
          domainEventMeta(
            clubId,
            actorId,
            "expense_reports",
            expense_reportsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "draft") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "finance",
          sourceRef: `expense_report:${expense_reportsId}`,
          decision: targetStatus === "approved" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toExpenseReports(updated);
  }

}

export async function getExpenseReportsService(): Promise<ExpenseReportsService> {
  return new ExpenseReportsService(await getDatabaseClient());
}
