import type {
  CultureJobTaskHandler,
  CultureJobTaskHandlerMap,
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
 * Culture job handlers.
 *
 * Every registered task performs a real check against the
 * culture_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains culture_event_outbox
 * through the module event runtime.
 */

const BirthdaysRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_birthdays`,
  );
  reportCount(ctx, "birthdays.record-count.weekly", count);
};

const CelebrationsStaleRecordReview: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM culture_celebrations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "celebrations.stale-record-review", rows);
};

const DietaryrequirementsRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_dietary_requirements`,
  );
  reportCount(ctx, "dietary-requirements.record-count.weekly", count);
};

const DinnerplansStaleRecordReview: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM culture_dinner_plans
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "dinner-plans.stale-record-review", rows);
};

const EventsStaleRecordReview: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM culture_events
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "events.stale-record-review", rows);
};

const ExpensesRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_expenses`,
  );
  reportCount(ctx, "expenses.record-count.weekly", count);
};

const FeedbackRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_feedback`,
  );
  reportCount(ctx, "feedback.record-count.weekly", count);
};

const RecognitionsRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_recognitions`,
  );
  reportCount(ctx, "recognitions.record-count.weekly", count);
};

const RsvpsStaleRecordReview: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM culture_rsvps
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "rsvps.stale-record-review", rows);
};

const SocialbudgetsRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_social_budgets`,
  );
  reportCount(ctx, "social-budgets.record-count.weekly", count);
};

const TraditionsRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_traditions`,
  );
  reportCount(ctx, "traditions.record-count.weekly", count);
};

const TransportRecordCount: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_transport`,
  );
  reportCount(ctx, "transport.record-count.weekly", count);
};

const outboxBacklog: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CultureJobTaskHandler = async (ctx) => {
  const { createCultureEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCultureEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: CultureJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM culture_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const cultureJobHandlers: CultureJobTaskHandlerMap = {
  "birthdays.record-count": BirthdaysRecordCount,
  "celebrations.stale-record-review": CelebrationsStaleRecordReview,
  "dietary-requirements.record-count": DietaryrequirementsRecordCount,
  "dinner-plans.stale-record-review": DinnerplansStaleRecordReview,
  "events.stale-record-review": EventsStaleRecordReview,
  "expenses.record-count": ExpensesRecordCount,
  "feedback.record-count": FeedbackRecordCount,
  "recognitions.record-count": RecognitionsRecordCount,
  "rsvps.stale-record-review": RsvpsStaleRecordReview,
  "social-budgets.record-count": SocialbudgetsRecordCount,
  "traditions.record-count": TraditionsRecordCount,
  "transport.record-count": TransportRecordCount,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
