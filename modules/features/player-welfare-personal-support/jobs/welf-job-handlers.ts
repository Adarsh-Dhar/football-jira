import type {
  WelfJobTaskHandler,
  WelfJobTaskHandlerMap,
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
 * Welf job handlers.
 *
 * Every registered task performs a real check against the
 * welf_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains welf_event_outbox
 * through the module event runtime.
 */

const CareerdevelopmentStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_career_development
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "career-development.stale-record-review", rows);
};

const CheckinsStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_check_ins
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "check-ins.stale-record-review", rows);
};

const CounsellingappointmentsStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_counselling_appointments
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "counselling-appointments.stale-record-review", rows);
};

const FamilysupportStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_family_support
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "family-support.stale-record-review", rows);
};

const FinancialeducationRecordCount: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM welf_financial_education`,
  );
  reportCount(ctx, "financial-education.record-count.weekly", count);
};

const GrievancesStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_grievances
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved', 'closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "grievances.stale-record-review", rows);
};

const LanguagesupportStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_language_support
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "language-support.stale-record-review", rows);
};

const ProfilesStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_profiles
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "profiles.stale-record-review", rows);
};

const RelocationassistanceStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_relocation_assistance
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "relocation-assistance.stale-record-review", rows);
};

const RetirementtransitionStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_retirement_transition
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "retirement-transition.stale-record-review", rows);
};

const SupportrequestsStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_support_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "support-requests.stale-record-review", rows);
};

const WorkloadconcernsStaleRecordReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM welf_workload_concerns
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "workload-concerns.stale-record-review", rows);
};

const outboxBacklog: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM welf_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM welf_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: WelfJobTaskHandler = async (ctx) => {
  const { createWelfEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createWelfEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: WelfJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM welf_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const welfJobHandlers: WelfJobTaskHandlerMap = {
  "career-development.stale-record-review": CareerdevelopmentStaleRecordReview,
  "check-ins.stale-record-review": CheckinsStaleRecordReview,
  "counselling-appointments.stale-record-review": CounsellingappointmentsStaleRecordReview,
  "family-support.stale-record-review": FamilysupportStaleRecordReview,
  "financial-education.record-count": FinancialeducationRecordCount,
  "grievances.stale-record-review": GrievancesStaleRecordReview,
  "language-support.stale-record-review": LanguagesupportStaleRecordReview,
  "profiles.stale-record-review": ProfilesStaleRecordReview,
  "relocation-assistance.stale-record-review": RelocationassistanceStaleRecordReview,
  "retirement-transition.stale-record-review": RetirementtransitionStaleRecordReview,
  "support-requests.stale-record-review": SupportrequestsStaleRecordReview,
  "workload-concerns.stale-record-review": WorkloadconcernsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
