import type {
  MdayJobTaskHandler,
  MdayJobTaskHandlerMap,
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
 * Mday job handlers.
 *
 * Every registered task performs a real check against the
 * mday_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains mday_event_outbox
 * through the module event runtime.
 */

const ChecklistitemsStaleRecordReview: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mday_checklist_items
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "checklist-items.stale-record-review", rows);
};

const EmergencyproceduresStaleRecordReview: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mday_emergency_procedures
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "emergency-procedures.stale-record-review", rows);
};

const IncidentsStaleRecordReview: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mday_incidents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "incidents.stale-record-review", rows);
};

const MatchdayplansStaleRecordReview: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM mday_matchday_plans
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "matchday-plans.stale-record-review", rows);
};

const outboxBacklog: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mday_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mday_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: MdayJobTaskHandler = async (ctx) => {
  const { createMdayEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMdayEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: MdayJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM mday_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: MdayJobTaskHandler = async (ctx) => {
  const { createMdayEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMdayEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const mdayJobHandlers: MdayJobTaskHandlerMap = {
  "checklist-items.stale-record-review": ChecklistitemsStaleRecordReview,
  "emergency-procedures.stale-record-review": EmergencyproceduresStaleRecordReview,
  "incidents.stale-record-review": IncidentsStaleRecordReview,
  "matchday-plans.stale-record-review": MatchdayplansStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
