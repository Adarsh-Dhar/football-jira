import type {
  EthicsJobTaskHandler,
  EthicsJobTaskHandlerMap,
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
 * Ethics job handlers.
 *
 * Every registered task performs a real check against the
 * ethics_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains ethics_event_outbox
 * through the module event runtime.
 */

const AcknowledgementsRecordCount: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ethics_acknowledgements`,
  );
  reportCount(ctx, "acknowledgements.record-count.weekly", count);
};

const AuditactionsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_audit_actions
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "audit-actions.stale-record-review", rows);
};

const AuditsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_audits
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "audits.stale-record-review", rows);
};

const DeclarationsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_declarations
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "declarations.stale-record-review", rows);
};

const GiftshospitalityStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_gifts_hospitality
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "gifts-hospitality.stale-record-review", rows);
};

const IntegrityreportsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_integrity_reports
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "integrity-reports.stale-record-review", rows);
};

const InvestigationsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_investigations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "investigations.stale-record-review", rows);
};

const PoliciesStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_policies
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "policies.stale-record-review", rows);
};

const SafeguardingcasesStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_safeguarding_cases
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "safeguarding-cases.stale-record-review", rows);
};

const TrainingcompletionsRecordCount: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ethics_training_completions`,
  );
  reportCount(ctx, "training-completions.record-count.weekly", count);
};

const TrainingcoursesStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_training_courses
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "training-courses.stale-record-review", rows);
};

const WhistleblowingreportsStaleRecordReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ethics_whistleblowing_reports
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "whistleblowing-reports.stale-record-review", rows);
};

const outboxBacklog: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ethics_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ethics_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: EthicsJobTaskHandler = async (ctx) => {
  const { createEthicsEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createEthicsEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: EthicsJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ethics_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const ethicsJobHandlers: EthicsJobTaskHandlerMap = {
  "acknowledgements.record-count": AcknowledgementsRecordCount,
  "audit-actions.stale-record-review": AuditactionsStaleRecordReview,
  "audits.stale-record-review": AuditsStaleRecordReview,
  "declarations.stale-record-review": DeclarationsStaleRecordReview,
  "gifts-hospitality.stale-record-review": GiftshospitalityStaleRecordReview,
  "integrity-reports.stale-record-review": IntegrityreportsStaleRecordReview,
  "investigations.stale-record-review": InvestigationsStaleRecordReview,
  "policies.stale-record-review": PoliciesStaleRecordReview,
  "safeguarding-cases.stale-record-review": SafeguardingcasesStaleRecordReview,
  "training-completions.record-count": TrainingcompletionsRecordCount,
  "training-courses.stale-record-review": TrainingcoursesStaleRecordReview,
  "whistleblowing-reports.stale-record-review": WhistleblowingreportsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
