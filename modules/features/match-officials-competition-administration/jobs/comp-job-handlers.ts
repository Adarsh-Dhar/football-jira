import type {
  CompJobTaskHandler,
  CompJobTaskHandlerMap,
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
 * Comp job handlers.
 *
 * Every registered task performs a real check against the
 * comp_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains comp_event_outbox
 * through the module event runtime.
 */

const AdminreportsStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_admin_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "admin-reports.stale-record-review", rows);
};

const AppealdeadlinesStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_appeal_deadlines
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('expired')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "appeal-deadlines.stale-record-review", rows);
};

const CompetitionregistrationsStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_competition_registrations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "competition-registrations.stale-record-review", rows);
};

const CompetitionrulesStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_competition_rules
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "competition-rules.stale-record-review", rows);
};

const CorrespondenceRecordCount: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comp_correspondence`,
  );
  reportCount(ctx, "correspondence.record-count.weekly", count);
};

const DeadlinesStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_deadlines
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "deadlines.stale-record-review", rows);
};

const DisciplinarynoticesStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_disciplinary_notices
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "disciplinary-notices.stale-record-review", rows);
};

const EligibilitychecksStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_eligibility_checks
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "eligibility-checks.stale-record-review", rows);
};

const MatchdocumentsStaleRecordReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM comp_match_documents
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "match-documents.stale-record-review", rows);
};

const MatchofficialsRecordCount: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comp_match_officials`,
  );
  reportCount(ctx, "match-officials.record-count.weekly", count);
};

const outboxBacklog: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comp_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comp_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CompJobTaskHandler = async (ctx) => {
  const { createCompEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCompEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: CompJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM comp_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const compJobHandlers: CompJobTaskHandlerMap = {
  "admin-reports.stale-record-review": AdminreportsStaleRecordReview,
  "appeal-deadlines.stale-record-review": AppealdeadlinesStaleRecordReview,
  "competition-registrations.stale-record-review": CompetitionregistrationsStaleRecordReview,
  "competition-rules.stale-record-review": CompetitionrulesStaleRecordReview,
  "correspondence.record-count": CorrespondenceRecordCount,
  "deadlines.stale-record-review": DeadlinesStaleRecordReview,
  "disciplinary-notices.stale-record-review": DisciplinarynoticesStaleRecordReview,
  "eligibility-checks.stale-record-review": EligibilitychecksStaleRecordReview,
  "match-documents.stale-record-review": MatchdocumentsStaleRecordReview,
  "match-officials.record-count": MatchofficialsRecordCount,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
