import type {
  DiscJobTaskHandler,
  DiscJobTaskHandlerMap,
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
 * Disc job handlers.
 *
 * Every registered task performs a real check against the
 * disc_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains disc_event_outbox
 * through the module event runtime.
 */

const AppealsStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_appeals
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "appeals.stale-record-review", rows);
};

const CategoriesStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_categories
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "categories.stale-record-review", rows);
};

const ExemptionsStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_exemptions
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "exemptions.stale-record-review", rows);
};

const FinefundentriesRecordCount: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM disc_fine_fund_entries`,
  );
  reportCount(ctx, "fine-fund-entries.record-count.weekly", count);
};

const IncidentsStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_incidents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "incidents.stale-record-review", rows);
};

const PoliciesStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_policies
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "policies.stale-record-review", rows);
};

const ReportsStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "reports.stale-record-review", rows);
};

const SanctionnotificationsRecordCount: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM disc_sanction_notifications`,
  );
  reportCount(ctx, "sanction-notifications.record-count.weekly", count);
};

const SanctionsStaleRecordReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM disc_sanctions
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "sanctions.stale-record-review", rows);
};

const outboxBacklog: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM disc_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM disc_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: DiscJobTaskHandler = async (ctx) => {
  const { createDiscEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createDiscEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: DiscJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM disc_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const discJobHandlers: DiscJobTaskHandlerMap = {
  "appeals.stale-record-review": AppealsStaleRecordReview,
  "categories.stale-record-review": CategoriesStaleRecordReview,
  "exemptions.stale-record-review": ExemptionsStaleRecordReview,
  "fine-fund-entries.record-count": FinefundentriesRecordCount,
  "incidents.stale-record-review": IncidentsStaleRecordReview,
  "policies.stale-record-review": PoliciesStaleRecordReview,
  "reports.stale-record-review": ReportsStaleRecordReview,
  "sanction-notifications.record-count": SanctionnotificationsRecordCount,
  "sanctions.stale-record-review": SanctionsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
