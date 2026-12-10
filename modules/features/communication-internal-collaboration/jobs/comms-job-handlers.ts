import type {
  CommsJobTaskHandler,
  CommsJobTaskHandlerMap,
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
 * Comms job handlers.
 *
 * Every registered task performs a real check against the
 * comms_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains comms_event_outbox
 * through the module event runtime.
 */

const AcknowledgementsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_acknowledgements
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "acknowledgements.stale-record-review", rows);
};

const ActionitemsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_action_items
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "action-items.stale-record-review", rows);
};

const AnnouncementsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_announcements
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "announcements.stale-record-review", rows);
};

const EscalationsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_escalations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "escalations.stale-record-review", rows);
};

const MeetingsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_meetings
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "meetings.stale-record-review", rows);
};

const MessagethreadsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_message_threads
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "message-threads.stale-record-review", rows);
};

const ShareddocumentsStaleRecordReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comms_shared_documents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('archived')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "shared-documents.stale-record-review", rows);
};

const outboxBacklog: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comms_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comms_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CommsJobTaskHandler = async (ctx) => {
  const { createCommsEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCommsEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: CommsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comms_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const commsJobHandlers: CommsJobTaskHandlerMap = {
  "acknowledgements.stale-record-review": AcknowledgementsStaleRecordReview,
  "action-items.stale-record-review": ActionitemsStaleRecordReview,
  "announcements.stale-record-review": AnnouncementsStaleRecordReview,
  "escalations.stale-record-review": EscalationsStaleRecordReview,
  "meetings.stale-record-review": MeetingsStaleRecordReview,
  "message-threads.stale-record-review": MessagethreadsStaleRecordReview,
  "shared-documents.stale-record-review": ShareddocumentsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
