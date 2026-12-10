import type {
  FinJobTaskHandler,
  FinJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";

/**
 * Fin job handlers.
 *
 * Every registered task performs a real check against the
 * fin_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains fin_event_outbox
 * through the module event runtime.
 */

const BudgetlinesRecordCount: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_budget_lines`,
  );
  reportCount(ctx, "budget-lines.record-count.weekly", count);
};

const BudgetsStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_budgets
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "budgets.stale-record-review", rows);
};

const ExpendituresRecordCount: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_expenditures`,
  );
  reportCount(ctx, "expenditures.record-count.weekly", count);
};

const ExpensereportsStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_expense_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "expense-reports.stale-record-review", rows);
};

const FinancialreportsStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_financial_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "financial-reports.stale-record-review", rows);
};

const FinefundledgerRecordCount: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_fine_fund_ledger`,
  );
  reportCount(ctx, "fine-fund-ledger.record-count.weekly", count);
};

const InvoicesStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_invoices
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "invoices.stale-record-review", rows);
};

const PurchaserequestsStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_purchase_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "purchase-requests.stale-record-review", rows);
};

const SuppliersStaleRecordReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fin_suppliers
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "suppliers.stale-record-review", rows);
};

const outboxBacklog: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: FinJobTaskHandler = async (ctx) => {
  const { createFinEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createFinEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: FinJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fin_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const finJobHandlers: FinJobTaskHandlerMap = {
  "budget-lines.record-count": BudgetlinesRecordCount,
  "budgets.stale-record-review": BudgetsStaleRecordReview,
  "expenditures.record-count": ExpendituresRecordCount,
  "expense-reports.stale-record-review": ExpensereportsStaleRecordReview,
  "financial-reports.stale-record-review": FinancialreportsStaleRecordReview,
  "fine-fund-ledger.record-count": FinefundledgerRecordCount,
  "invoices.stale-record-review": InvoicesStaleRecordReview,
  "purchase-requests.stale-record-review": PurchaserequestsStaleRecordReview,
  "suppliers.stale-record-review": SuppliersStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
