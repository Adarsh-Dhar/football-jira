import type {
  InjuryManagementJobTaskHandler,
  InjuryManagementJobTaskHandlerMap,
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
 * Injury-management job handlers.
 *
 * Every registered task performs a real check against the
 * injury_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains injury_event_outbox
 * through the module event runtime.
 *
 * Only availability-level data is queried for cross-module
 * signals - no clinical detail leaves this module.
 */

// ---------------------------------------------------------------------------
// injuries
// ---------------------------------------------------------------------------

const openInjuryReview: InjuryManagementJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, occurred_on, status, club_id
     FROM injury_injuries
     WHERE status <> 'recovered'
       AND updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "injuries.open-injury-review", rows);
};

const reinjuryWatch: InjuryManagementJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT player_id, club_id, COUNT(*)::int AS injury_count
     FROM injury_injuries
     WHERE occurred_on > CURRENT_DATE - interval '12 months'
     GROUP BY player_id, club_id
     HAVING COUNT(*) >= 2
     ORDER BY injury_count DESC
     LIMIT 200`,
  );
  reportFindings(ctx, "injuries.reinjury-watch", rows);
};

// ---------------------------------------------------------------------------
// assessments
// ---------------------------------------------------------------------------

const upcomingAssessment: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, scheduled_at, clinician_id, club_id
       FROM injury_assessments
       WHERE status = 'scheduled'
         AND scheduled_at BETWEEN now() AND now() + interval '48 hours'
       ORDER BY scheduled_at`,
    );
    reportFindings(
      ctx,
      "assessments.upcoming-assessment",
      rows,
    );
  };

const staleAssessment: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, scheduled_at, club_id
       FROM injury_assessments
       WHERE status = 'scheduled'
         AND scheduled_at < now()
       ORDER BY scheduled_at
       LIMIT 200`,
    );
    reportFindings(ctx, "assessments.stale-assessment", rows);
  };

// ---------------------------------------------------------------------------
// treatment plans
// ---------------------------------------------------------------------------

const draftTreatmentPlanReview: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, plan_ref, updated_at, club_id
       FROM injury_treatment_plans
       WHERE status = 'draft'
         AND updated_at < now() - interval '14 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "treatment-plans.draft-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// rehab sessions
// ---------------------------------------------------------------------------

const upcomingRehabSession: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, rehab_plan_id, scheduled_at, club_id
       FROM injury_rehab_sessions
       WHERE status = 'scheduled'
         AND scheduled_at BETWEEN now() AND now() + interval '24 hours'
       ORDER BY scheduled_at`,
    );
    reportFindings(
      ctx,
      "rehab-sessions.upcoming-session",
      rows,
    );
  };

const missedRehabSession: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, rehab_plan_id, scheduled_at, club_id
       FROM injury_rehab_sessions
       WHERE status = 'scheduled'
         AND scheduled_at < now()
       ORDER BY scheduled_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "rehab-sessions.missed-detection",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// milestones
// ---------------------------------------------------------------------------

const overdueMilestone: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, title, target_on, club_id
       FROM injury_milestones
       WHERE status = 'pending'
         AND target_on IS NOT NULL
         AND target_on < CURRENT_DATE
       ORDER BY target_on
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "milestones.overdue-milestone",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// training restrictions
// ---------------------------------------------------------------------------

const expiringRestriction: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, injury_id, permitted_activity,
              effective_from, effective_to, club_id
       FROM injury_training_restrictions
       WHERE status = 'active'
         AND effective_to IS NOT NULL
         AND effective_to BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY effective_to`,
    );
    reportFindings(
      ctx,
      "training-restrictions.expiring-soon",
      rows,
    );
  };

const expiredActiveRestriction: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, injury_id, effective_to, club_id
       FROM injury_training_restrictions
       WHERE status = 'active'
         AND effective_to IS NOT NULL
         AND effective_to < CURRENT_DATE
       ORDER BY effective_to
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "training-restrictions.expired-active",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// availability
// ---------------------------------------------------------------------------

const expectedReturnReview: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, availability_status,
              expected_return_on, club_id
       FROM injury_availability
       WHERE status = 'current'
         AND availability_status <> 'available'
         AND expected_return_on IS NOT NULL
         AND expected_return_on < CURRENT_DATE
       ORDER BY expected_return_on
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "availability.expected-return-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// return to training
// ---------------------------------------------------------------------------

const stalledReturnToTraining: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, stage, planned_on, updated_at, club_id
       FROM injury_return_to_training
       WHERE status = 'in_progress'
         AND updated_at < now() - interval '14 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "return-to-training.stalled-stage",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// clearances
// ---------------------------------------------------------------------------

const pendingClearanceReview: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, player_id, created_at, club_id
       FROM injury_clearances
       WHERE status = 'pending'
         AND created_at < now() - interval '3 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "clearances.pending-review",
      rows,
    );
  };

const stalePendingClearance: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, player_id, created_at, club_id
       FROM injury_clearances
       WHERE status = 'pending'
         AND created_at < now() - interval '14 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "clearances.stale-pending",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// staff assignments
// ---------------------------------------------------------------------------

const longRunningAssignment: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, injury_id, staff_id, responsibility,
              created_at, club_id
       FROM injury_staff_assignments
       WHERE status = 'assigned'
         AND created_at < now() - interval '90 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "staff-assignments.long-running",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// reports
// ---------------------------------------------------------------------------

const staleReportRequest: InjuryManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, period_start, period_end, created_at, club_id
       FROM injury_reports
       WHERE status = 'requested'
         AND created_at < now() - interval '7 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "reports.stale-request", rows);
  };

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: InjuryManagementJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM injury_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM injury_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: InjuryManagementJobTaskHandler = async (ctx) => {
  const { createInjuryManagementEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createInjuryManagementEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: InjuryManagementJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM injury_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const injuryManagementJobHandlers: InjuryManagementJobTaskHandlerMap = {
  "injuries.open-injury-review": openInjuryReview,
  "injuries.reinjury-watch": reinjuryWatch,

  "assessments.upcoming-assessment": upcomingAssessment,
  "assessments.stale-assessment": staleAssessment,

  "treatment-plans.draft-review": draftTreatmentPlanReview,

  "rehab-sessions.upcoming-session": upcomingRehabSession,
  "rehab-sessions.missed-detection": missedRehabSession,

  "milestones.overdue-milestone": overdueMilestone,

  "training-restrictions.expiring-soon": expiringRestriction,
  "training-restrictions.expired-active": expiredActiveRestriction,

  "availability.expected-return-review": expectedReturnReview,

  "return-to-training.stalled-stage": stalledReturnToTraining,

  "clearances.pending-review": pendingClearanceReview,
  "clearances.stale-pending": stalePendingClearance,

  "staff-assignments.long-running": longRunningAssignment,

  "reports.stale-request": staleReportRequest,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
