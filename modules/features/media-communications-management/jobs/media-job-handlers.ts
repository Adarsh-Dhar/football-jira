import type {
  MediaJobTaskHandler,
  MediaJobTaskHandlerMap,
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
 * Media job handlers.
 *
 * Every registered task performs a real check against the
 * media_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains media_event_outbox
 * through the module event runtime.
 */

const AccreditationsStaleRecordReview: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM media_accreditations
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "accreditations.stale-record-review", rows);
};

const MediarequestsStaleRecordReview: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM media_media_requests
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "media-requests.stale-record-review", rows);
};

const PressconferencesStaleRecordReview: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM media_press_conferences
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "press-conferences.stale-record-review", rows);
};

const StatementsStaleRecordReview: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM media_statements
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "statements.stale-record-review", rows);
};

const outboxBacklog: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM media_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM media_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: MediaJobTaskHandler = async (ctx) => {
  const { createMediaEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMediaEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: MediaJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM media_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: MediaJobTaskHandler = async (ctx) => {
  const { createMediaEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMediaEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const mediaJobHandlers: MediaJobTaskHandlerMap = {
  "accreditations.stale-record-review": AccreditationsStaleRecordReview,
  "media-requests.stale-record-review": MediarequestsStaleRecordReview,
  "press-conferences.stale-record-review": PressconferencesStaleRecordReview,
  "statements.stale-record-review": StatementsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
