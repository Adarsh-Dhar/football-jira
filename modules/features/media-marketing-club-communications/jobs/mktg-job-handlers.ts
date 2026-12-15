import type {
  MktgJobTaskHandler,
  MktgJobTaskHandlerMap,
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
 * Mktg job handlers.
 *
 * Every registered task performs a real check against the
 * mktg_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains mktg_event_outbox
 * through the module event runtime.
 */

const ApprovalsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_approvals
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "approvals.stale-record-review", rows);
};

const CalendarentriesStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_calendar_entries
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "calendar-entries.stale-record-review", rows);
};

const CampaignsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_campaigns
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "campaigns.stale-record-review", rows);
};

const ContentitemsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_content_items
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "content-items.stale-record-review", rows);
};

const CrisiscasesStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_crisis_cases
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "crisis-cases.stale-record-review", rows);
};

const InterviewsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_interviews
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "interviews.stale-record-review", rows);
};

const PerformancereportsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_performance_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "performance-reports.stale-record-review", rows);
};

const ProductionrequestsStaleRecordReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mktg_production_requests
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "production-requests.stale-record-review", rows);
};

const outboxBacklog: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mktg_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mktg_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: MktgJobTaskHandler = async (ctx) => {
  const { createMktgEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMktgEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: MktgJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mktg_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: MktgJobTaskHandler = async (ctx) => {
  const { createMktgEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMktgEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const mktgJobHandlers: MktgJobTaskHandlerMap = {
  "approvals.stale-record-review": ApprovalsStaleRecordReview,
  "calendar-entries.stale-record-review": CalendarentriesStaleRecordReview,
  "campaigns.stale-record-review": CampaignsStaleRecordReview,
  "content-items.stale-record-review": ContentitemsStaleRecordReview,
  "crisis-cases.stale-record-review": CrisiscasesStaleRecordReview,
  "interviews.stale-record-review": InterviewsStaleRecordReview,
  "performance-reports.stale-record-review": PerformancereportsStaleRecordReview,
  "production-requests.stale-record-review": ProductionrequestsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
