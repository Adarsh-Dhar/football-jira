import type {
  RelJobTaskHandler,
  RelJobTaskHandlerMap,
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
 * Rel job handlers.
 *
 * Every registered task performs a real check against the
 * rel_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains rel_event_outbox
 * through the module event runtime.
 */

const AgentcommunicationsRecordCount: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_agent_communications`,
  );
  reportCount(ctx, "agent-communications.record-count.weekly", count);
};

const ConcernsrequestsStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_concerns_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "concerns-requests.stale-record-review", rows);
};

const ContractdiscussionsStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_contract_discussions
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "contract-discussions.stale-record-review", rows);
};

const DevelopmentobjectivesStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_development_objectives
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "development-objectives.stale-record-review", rows);
};

const ExitinterviewsStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_exit_interviews
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "exit-interviews.stale-record-review", rows);
};

const FeedbacksessionsStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_feedback_sessions
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "feedback-sessions.stale-record-review", rows);
};

const GrievancesStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_grievances
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved', 'closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "grievances.stale-record-review", rows);
};

const LeadershipgroupStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_leadership_group
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "leadership-group.stale-record-review", rows);
};

const MeetingsStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_meetings
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "meetings.stale-record-review", rows);
};

const MentoringStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_mentoring
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "mentoring.stale-record-review", rows);
};

const RecognitionsRecordCount: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_recognitions`,
  );
  reportCount(ctx, "recognitions.record-count.weekly", count);
};

const SurveyresponsesRecordCount: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_survey_responses`,
  );
  reportCount(ctx, "survey-responses.record-count.weekly", count);
};

const SurveysStaleRecordReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM rel_surveys
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "surveys.stale-record-review", rows);
};

const outboxBacklog: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: RelJobTaskHandler = async (ctx) => {
  const { createRelEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createRelEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: RelJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM rel_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const relJobHandlers: RelJobTaskHandlerMap = {
  "agent-communications.record-count": AgentcommunicationsRecordCount,
  "concerns-requests.stale-record-review": ConcernsrequestsStaleRecordReview,
  "contract-discussions.stale-record-review": ContractdiscussionsStaleRecordReview,
  "development-objectives.stale-record-review": DevelopmentobjectivesStaleRecordReview,
  "exit-interviews.stale-record-review": ExitinterviewsStaleRecordReview,
  "feedback-sessions.stale-record-review": FeedbacksessionsStaleRecordReview,
  "grievances.stale-record-review": GrievancesStaleRecordReview,
  "leadership-group.stale-record-review": LeadershipgroupStaleRecordReview,
  "meetings.stale-record-review": MeetingsStaleRecordReview,
  "mentoring.stale-record-review": MentoringStaleRecordReview,
  "recognitions.record-count": RecognitionsRecordCount,
  "survey-responses.record-count": SurveyresponsesRecordCount,
  "surveys.stale-record-review": SurveysStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
