import type {
  CeventJobTaskHandler,
  CeventJobTaskHandlerMap,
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
 * Cevent job handlers.
 *
 * Every registered task performs a real check against the
 * cevent_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains cevent_event_outbox
 * through the module event runtime.
 */

const AppearancesStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_appearances
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "appearances.stale-record-review", rows);
};

const EventreportsStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_event_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "event-reports.stale-record-review", rows);
};

const EventsStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_events
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "events.stale-record-review", rows);
};

const ExpenditureRecordCount: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM cevent_expenditure`,
  );
  reportCount(ctx, "expenditure.record-count.weekly", count);
};

const GuestsStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_guests
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "guests.stale-record-review", rows);
};

const HospitalitypackagesStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_hospitality_packages
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "hospitality-packages.stale-record-review", rows);
};

const PartnersStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_partners
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "partners.stale-record-review", rows);
};

const RegistrationsStaleRecordReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM cevent_registrations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "registrations.stale-record-review", rows);
};

const outboxBacklog: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM cevent_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM cevent_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CeventJobTaskHandler = async (ctx) => {
  const { createCeventEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCeventEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: CeventJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM cevent_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const ceventJobHandlers: CeventJobTaskHandlerMap = {
  "appearances.stale-record-review": AppearancesStaleRecordReview,
  "event-reports.stale-record-review": EventreportsStaleRecordReview,
  "events.stale-record-review": EventsStaleRecordReview,
  "expenditure.record-count": ExpenditureRecordCount,
  "guests.stale-record-review": GuestsStaleRecordReview,
  "hospitality-packages.stale-record-review": HospitalitypackagesStaleRecordReview,
  "partners.stale-record-review": PartnersStaleRecordReview,
  "registrations.stale-record-review": RegistrationsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
