import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpenseReportsRepository,
  toExpenseReports,
} from "../repositories/expense-reports.repository.ts";
import {
  ReimbursementsRepository,
  toReimbursements,
} from "../repositories/reimbursements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { insertAuditRecord } from "../repositories/audit.repository.ts";
import {
  expenseReportsNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createExpenseReportsEvent } from "../events/expense-reports.events.ts";
import { createReimbursementsEvent } from "../events/reimbursements.events.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";

export interface ReimbursementsListQuery {
  page?: number;
  pageSize?: number;
}

export interface RecordReimbursementInput {
  amount: number;
  currency?: string;
  paidOn?: string;
  method: string;
  reference?: string;
}

/** Expense report statuses that may receive reimbursements. */
const REIMBURSABLE_STATUSES = ["approved"];

const EPSILON = 0.000001;

export class ReimbursementsService {
  private readonly db: SqlClient;

  constructor(db: SqlClient) {
    this.db = db;
  }

  /**
   * Reimbursement history for an expense report plus its live
   * balance summary.
   */
  async listForReport(
    clubId: string,
    expenseReportId: string,
    query: ReimbursementsListQuery,
  ) {
    const reports = new ExpenseReportsRepository(this.db);
    const report = await reports.findById(clubId, expenseReportId);
    if (!report) {
      throw expenseReportsNotFound(expenseReportId);
    }

    const reimbursements = new ReimbursementsRepository(this.db);
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await reimbursements.listByReport(
      clubId,
      expenseReportId,
      { page, limit },
    );

    const paidTotal = await reimbursements.recordedTotal(clubId, expenseReportId);
    const amount = Number(report.total ?? 0);
    const outstanding = Math.max(amount - paidTotal, 0);

    return {
      expenseReport: {
        ...toExpenseReports(report),
        amountReimbursed: paidTotal,
        outstandingAmount: outstanding,
        reimbursementStatus:
          paidTotal <= EPSILON
            ? "unreimbursed"
            : outstanding <= EPSILON
              ? "fully_reimbursed"
              : "partially_reimbursed",
      },
      reimbursements: paginatedResult(
        rows.map(toReimbursements),
        total,
        page,
        limit,
      ),
    };
  }

  /**
   * Record a (possibly partial) reimbursement against an approved
   * expense report. Runs in one transaction: reimbursement row,
   * expense report status flip to 'reimbursed' once the outstanding
   * balance reaches zero, outbox events and audit record commit
   * together.
   */
  async record(
    clubId: string,
    actorId: string | undefined,
    expenseReportId: string,
    input: RecordReimbursementInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const reports = new ExpenseReportsRepository(tx);
      const reimbursements = new ReimbursementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Lock the report row so concurrent reimbursements
      // serialise; totals below are recalculated against committed
      // rows only.
      const report = await reports.findByIdForUpdate(clubId, expenseReportId);
      if (!report) {
        throw expenseReportsNotFound(expenseReportId);
      }
      if (!REIMBURSABLE_STATUSES.includes(report.status)) {
        throw invalidInput(
          `Expense report ${expenseReportId} is '${report.status}' and cannot be reimbursed`,
          { expenseReportId, status: report.status },
        );
      }
      if (report.total == null || Number(report.total) <= 0) {
        throw invalidInput(
          `Expense report ${expenseReportId} has no reimbursable total`,
          { expenseReportId },
        );
      }
      if (!report.currency) {
        throw invalidInput(
          "Expense report currency must be assigned before reimbursement",
        );
      }
      if (input.currency && input.currency !== report.currency) {
        throw invalidInput(
          "Reimbursement currency must match expense report currency",
        );
      }

      const paidSoFar = await reimbursements.recordedTotal(
        clubId,
        expenseReportId,
      );
      const reportTotal = Number(report.total);
      const outstanding = reportTotal - paidSoFar;

      if (input.amount <= 0) {
        throw invalidInput("Reimbursement amount must be positive");
      }
      if (input.amount > outstanding + EPSILON) {
        throw invalidInput(
          `Reimbursement of ${input.amount} exceeds the outstanding balance of ${outstanding}`,
          { expenseReportId, amount: input.amount, outstanding },
        );
      }

      const row = await reimbursements.create({
        clubId,
        expenseReportId,
        amount: input.amount,
        currency: report.currency,
        paidOn: input.paidOn ?? new Date().toISOString().slice(0, 10),
        method: input.method,
        reference: input.reference,
        recordedBy: actorId,
      });

      const newPaidTotal = paidSoFar + input.amount;
      const fullyReimbursed = newPaidTotal >= reportTotal - EPSILON;

      let updatedReport = report;
      if (fullyReimbursed && report.status !== "reimbursed") {
        const updated = await reports.update(clubId, expenseReportId, {
          status: "reimbursed",
        });
        if (!updated) {
          throw expenseReportsNotFound(expenseReportId);
        }
        updatedReport = updated;
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "reimbursements",
        row.id,
        correlationId,
      );

      await outbox.append(
        createReimbursementsEvent("recorded", toReimbursements(row), meta),
      );
      if (fullyReimbursed && report.status !== "reimbursed") {
        await outbox.append(
          createExpenseReportsEvent(
            "reimbursed",
            toExpenseReports(updatedReport),
            { ...meta, aggregateType: "expense_reports", aggregateId: expenseReportId },
          ),
        );
      }

      // Every reimbursement transaction is audited, including who
      // recorded it.
      await insertAuditRecord(tx, {
        clubId,
        actorId,
        action: "reimbursements.record",
        resourceType: "reimbursements",
        resourceId: row.id,
        outcome: "success",
        occurredAt: new Date().toISOString(),
        metadata: {
          expenseReportId,
          amount: input.amount,
          currency: report.currency,
          method: input.method,
          reference: input.reference ?? null,
          reportStatus: fullyReimbursed ? "reimbursed" : report.status,
          amountReimbursed: newPaidTotal,
        },
      });

      return {
        reimbursement: toReimbursements(row),
        expenseReport: {
          ...toExpenseReports(updatedReport),
          amountReimbursed: newPaidTotal,
          outstandingAmount: Math.max(reportTotal - newPaidTotal, 0),
        },
      };
    });
  }
}

export async function getReimbursementsService(): Promise<ReimbursementsService> {
  return new ReimbursementsService(await getDatabaseClient());
}
