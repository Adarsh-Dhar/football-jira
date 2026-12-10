import type {
  HrJobTaskHandler,
  HrJobTaskHandlerMap,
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
 * Hr job handlers.
 *
 * Every registered task performs a real check against the
 * hr_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains hr_event_outbox
 * through the module event runtime.
 */

const ContractsStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_contracts
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "contracts.stale-record-review", rows);
};

const DepartmenttransfersStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_department_transfers
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected', 'completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "department-transfers.stale-record-review", rows);
};

const DisciplinarycasesStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_disciplinary_cases
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "disciplinary-cases.stale-record-review", rows);
};

const DocumentsRecordCount: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_documents`,
  );
  reportCount(ctx, "documents.record-count.weekly", count);
};

const FeedbackRecordCount: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_feedback`,
  );
  reportCount(ctx, "feedback.record-count.weekly", count);
};

const GrievancesStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_grievances
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved', 'closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "grievances.stale-record-review", rows);
};

const LeaverequestsStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_leave_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "leave-requests.stale-record-review", rows);
};

const OffboardingtasksStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_offboarding_tasks
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "offboarding-tasks.stale-record-review", rows);
};

const OnboardingtasksStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_onboarding_tasks
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "onboarding-tasks.stale-record-review", rows);
};

const PerformancereviewsStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_performance_reviews
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "performance-reviews.stale-record-review", rows);
};

const ShiftsRecordCount: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_shifts`,
  );
  reportCount(ctx, "shifts.record-count.weekly", count);
};

const StaffStaleRecordReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM hr_staff
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('left')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "staff.stale-record-review", rows);
};

const TrainingrecordsRecordCount: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_training_records`,
  );
  reportCount(ctx, "training-records.record-count.weekly", count);
};

const outboxBacklog: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: HrJobTaskHandler = async (ctx) => {
  const { createHrEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createHrEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: HrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM hr_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const hrJobHandlers: HrJobTaskHandlerMap = {
  "contracts.stale-record-review": ContractsStaleRecordReview,
  "department-transfers.stale-record-review": DepartmenttransfersStaleRecordReview,
  "disciplinary-cases.stale-record-review": DisciplinarycasesStaleRecordReview,
  "documents.record-count": DocumentsRecordCount,
  "feedback.record-count": FeedbackRecordCount,
  "grievances.stale-record-review": GrievancesStaleRecordReview,
  "leave-requests.stale-record-review": LeaverequestsStaleRecordReview,
  "offboarding-tasks.stale-record-review": OffboardingtasksStaleRecordReview,
  "onboarding-tasks.stale-record-review": OnboardingtasksStaleRecordReview,
  "performance-reviews.stale-record-review": PerformancereviewsStaleRecordReview,
  "shifts.record-count": ShiftsRecordCount,
  "staff.stale-record-review": StaffStaleRecordReview,
  "training-records.record-count": TrainingrecordsRecordCount,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
