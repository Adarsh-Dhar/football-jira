import type {
  CtrJobTaskHandler,
  CtrJobTaskHandlerMap,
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
 * Ctr job handlers.
 *
 * Every registered task performs a real check against the
 * ctr_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains ctr_event_outbox
 * through the module event runtime.
 */

// ---------------------------------------------------------------------------
// contracts
// ---------------------------------------------------------------------------

const expiringContractReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, expires_on, status, club_id
     FROM ctr_contracts
     WHERE status IN ('approved', 'active')
       AND expires_on IS NOT NULL
       AND expires_on BETWEEN current_date AND current_date + interval '60 days'
     ORDER BY expires_on
     LIMIT 200`,
  );
  reportFindings(ctx, "contracts.expiring-contract-review", rows);
};

const staleDraftReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, updated_at, club_id
     FROM ctr_contracts
     WHERE status = 'draft'
       AND updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "contracts.stale-draft-review", rows);
};

// ---------------------------------------------------------------------------
// renewals
// ---------------------------------------------------------------------------

const dueRenewalReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, contract_id, due_on, club_id
     FROM ctr_renewals
     WHERE status = 'open'
       AND due_on IS NOT NULL
       AND due_on BETWEEN current_date AND current_date + interval '30 days'
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(ctx, "renewals.due-renewal-review", rows);
};

const overdueRenewalReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, contract_id, due_on, club_id
     FROM ctr_renewals
     WHERE status = 'open'
       AND due_on IS NOT NULL
       AND due_on < current_date
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(ctx, "renewals.overdue-renewal-review", rows);
};

// ---------------------------------------------------------------------------
// loans
// ---------------------------------------------------------------------------

const activeLoanReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, other_club, ends_on, club_id
     FROM ctr_loans
     WHERE status = 'active'
     ORDER BY ends_on NULLS LAST
     LIMIT 200`,
  );
  reportFindings(ctx, "loans.active-loan-review", rows);
};

const endingLoanReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, other_club, ends_on, club_id
     FROM ctr_loans
     WHERE status = 'active'
       AND ends_on IS NOT NULL
       AND ends_on BETWEEN current_date AND current_date + interval '14 days'
     ORDER BY ends_on
     LIMIT 200`,
  );
  reportFindings(ctx, "loans.ending-loan-review", rows);
};

// ---------------------------------------------------------------------------
// transfers
// ---------------------------------------------------------------------------

const staleNegotiationReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, other_club, updated_at, club_id
     FROM ctr_transfers
     WHERE status = 'negotiating'
       AND updated_at < now() - interval '21 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "transfers.stale-negotiation-review", rows);
};

const approvedNotCompletedReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, other_club, updated_at, club_id
     FROM ctr_transfers
     WHERE status = 'approved'
       AND updated_at < now() - interval '7 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "transfers.approved-not-completed-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// registrations
// ---------------------------------------------------------------------------

const pendingRegistrationReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, competition, due_on, club_id
     FROM ctr_registrations
     WHERE status = 'pending'
     ORDER BY due_on NULLS LAST
     LIMIT 200`,
  );
  reportFindings(ctx, "registrations.pending-registration-review", rows);
};

const dueSoonRegistrationReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, competition, due_on, club_id
     FROM ctr_registrations
     WHERE status IN ('pending', 'submitted')
       AND due_on IS NOT NULL
       AND due_on BETWEEN current_date AND current_date + interval '14 days'
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "registrations.due-soon-registration-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// transfer windows
// ---------------------------------------------------------------------------

const upcomingWindowReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, opens_on, closes_on, club_id
     FROM ctr_transfer_windows
     WHERE status = 'upcoming'
       AND opens_on IS NOT NULL
       AND opens_on BETWEEN current_date AND current_date + interval '14 days'
     ORDER BY opens_on
     LIMIT 200`,
  );
  reportFindings(ctx, "transfer-windows.upcoming-window-review", rows);
};

const closingSoonReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, opens_on, closes_on, club_id
     FROM ctr_transfer_windows
     WHERE status = 'open'
       AND closes_on IS NOT NULL
       AND closes_on BETWEEN current_date AND current_date + interval '2 days'
     ORDER BY closes_on
     LIMIT 200`,
  );
  reportFindings(ctx, "transfer-windows.closing-soon-review", rows);
};

// ---------------------------------------------------------------------------
// agents
// ---------------------------------------------------------------------------

const inactiveAgentReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, agency, updated_at, club_id
     FROM ctr_agents
     WHERE status = 'inactive'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "agents.inactive-agent-review", rows);
};

// ---------------------------------------------------------------------------
// obligations
// ---------------------------------------------------------------------------

const dueObligationReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, contract_id, obligation_type, due_on, club_id
     FROM ctr_obligations
     WHERE status = 'pending'
       AND due_on IS NOT NULL
       AND due_on BETWEEN current_date AND current_date + interval '30 days'
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(ctx, "obligations.due-obligation-review", rows);
};

const overdueObligationReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, contract_id, obligation_type, due_on, club_id
     FROM ctr_obligations
     WHERE status = 'pending'
       AND due_on IS NOT NULL
       AND due_on < current_date
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(ctx, "obligations.overdue-obligation-review", rows);
};

// ---------------------------------------------------------------------------
// work permits
// ---------------------------------------------------------------------------

const expiringPermitReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, permit_type, expires_on, club_id
     FROM ctr_work_permits
     WHERE status = 'granted'
       AND expires_on IS NOT NULL
       AND expires_on BETWEEN current_date AND current_date + interval '60 days'
     ORDER BY expires_on
     LIMIT 200`,
  );
  reportFindings(ctx, "work-permits.expiring-permit-review", rows);
};

const pendingPermitReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, player_id, permit_type, updated_at, club_id
     FROM ctr_work_permits
     WHERE status = 'pending'
       AND updated_at < now() - interval '14 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "work-permits.pending-permit-review", rows);
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ctr_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ctr_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CtrJobTaskHandler = async (ctx) => {
  const { createCtrEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCtrEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: CtrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ctr_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const ctrJobHandlers: CtrJobTaskHandlerMap = {
  "contracts.expiring-contract-review": expiringContractReview,
  "contracts.stale-draft-review": staleDraftReview,

  "renewals.due-renewal-review": dueRenewalReview,
  "renewals.overdue-renewal-review": overdueRenewalReview,

  "loans.active-loan-review": activeLoanReview,
  "loans.ending-loan-review": endingLoanReview,

  "transfers.stale-negotiation-review": staleNegotiationReview,
  "transfers.approved-not-completed-review":
    approvedNotCompletedReview,

  "registrations.pending-registration-review":
    pendingRegistrationReview,
  "registrations.due-soon-registration-review":
    dueSoonRegistrationReview,

  "transfer-windows.upcoming-window-review":
    upcomingWindowReview,
  "transfer-windows.closing-soon-review": closingSoonReview,

  "agents.inactive-agent-review": inactiveAgentReview,

  "obligations.due-obligation-review": dueObligationReview,
  "obligations.overdue-obligation-review": overdueObligationReview,

  "work-permits.expiring-permit-review": expiringPermitReview,
  "work-permits.pending-permit-review": pendingPermitReview,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
