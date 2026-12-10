import type {
  RecruitJobTaskHandler,
  RecruitJobTaskHandlerMap,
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
 * Recruit job handlers.
 *
 * Every registered task performs a real check against the
 * recruit_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains recruit_event_outbox
 * through the module event runtime.
 */

const ApprovalsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_approvals
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "approvals.stale-record-review", rows);
};

const DuediligenceStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_due_diligence
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "due-diligence.stale-record-review", rows);
};

const MedicalrequestsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_medical_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "medical-requests.stale-record-review", rows);
};

const MeetingsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_meetings
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "meetings.stale-record-review", rows);
};

const ReportsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "reports.stale-record-review", rows);
};

const ScoutingassignmentsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_scouting_assignments
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "scouting-assignments.stale-record-review", rows);
};

const ScoutingreportsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_scouting_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "scouting-reports.stale-record-review", rows);
};

const ShortlistsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_shortlists
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "shortlists.stale-record-review", rows);
};

const TargetsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_targets
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "targets.stale-record-review", rows);
};

const TrialsStaleRecordReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM recruit_trials
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "trials.stale-record-review", rows);
};

const outboxBacklog: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM recruit_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM recruit_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: RecruitJobTaskHandler = async (ctx) => {
  const { createRecruitEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createRecruitEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: RecruitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM recruit_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const recruitJobHandlers: RecruitJobTaskHandlerMap = {
  "approvals.stale-record-review": ApprovalsStaleRecordReview,
  "due-diligence.stale-record-review": DuediligenceStaleRecordReview,
  "medical-requests.stale-record-review": MedicalrequestsStaleRecordReview,
  "meetings.stale-record-review": MeetingsStaleRecordReview,
  "reports.stale-record-review": ReportsStaleRecordReview,
  "scouting-assignments.stale-record-review": ScoutingassignmentsStaleRecordReview,
  "scouting-reports.stale-record-review": ScoutingreportsStaleRecordReview,
  "shortlists.stale-record-review": ShortlistsStaleRecordReview,
  "targets.stale-record-review": TargetsStaleRecordReview,
  "trials.stale-record-review": TrialsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
