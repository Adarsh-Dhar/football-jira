import type {
  AiopsJobTaskHandler,
  AiopsJobTaskHandlerMap,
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
 * Aiops job handlers.
 *
 * Every registered task performs a real check against the
 * aiops_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains aiops_event_outbox
 * through the module event runtime.
 */

const AgentsStaleRecordReview: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM aiops_agents
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "agents.stale-record-review", rows);
};

const BriefingsStaleRecordReview: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM aiops_briefings
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "briefings.stale-record-review", rows);
};

const QueriesStaleRecordReview: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM aiops_queries
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "queries.stale-record-review", rows);
};

const SuggestionsStaleRecordReview: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM aiops_suggestions
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "suggestions.stale-record-review", rows);
};

const outboxBacklog: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM aiops_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM aiops_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: AiopsJobTaskHandler = async (ctx) => {
  const { createAiopsEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createAiopsEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: AiopsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM aiops_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const aiopsJobHandlers: AiopsJobTaskHandlerMap = {
  "agents.stale-record-review": AgentsStaleRecordReview,
  "briefings.stale-record-review": BriefingsStaleRecordReview,
  "queries.stale-record-review": QueriesStaleRecordReview,
  "suggestions.stale-record-review": SuggestionsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
