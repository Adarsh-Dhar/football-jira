import type {
  CoachingTrainingJobTaskHandler,
  CoachingTrainingJobTaskHandlerMap,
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
 * Coaching-training job handlers.
 *
 * Every registered task performs a real check against the
 * coach_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate concern
 * handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains coach_event_outbox
 * through the module event runtime and
 * maintenance.foreign-outbox-drain consumes sibling-module
 * outboxes for training-review signals.
 */

// ---------------------------------------------------------------------------
// sessions
// ---------------------------------------------------------------------------

const upcomingSessionReminder: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, session_date, start_time, location, club_id
       FROM coach_sessions
       WHERE status = 'planned'
         AND session_date BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '2 days'
       ORDER BY session_date, start_time`,
    );
    reportFindings(ctx, "sessions.upcoming-session-reminder", rows);
  };

const unclosedSessionReview: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, session_date, status, club_id
       FROM coach_sessions
       WHERE status = 'planned'
         AND session_date < CURRENT_DATE
       ORDER BY session_date
       LIMIT 200`,
    );
    reportFindings(ctx, "sessions.unclosed-session-review", rows);
  };

// ---------------------------------------------------------------------------
// session plans
// ---------------------------------------------------------------------------

const pendingPlanApproval: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT p.id, p.session_id, p.created_at, p.club_id,
              s.session_date, s.title AS session_title
       FROM coach_session_plans p
       JOIN coach_sessions s
         ON s.club_id = p.club_id AND s.id = p.session_id
       WHERE p.status = 'draft'
         AND s.status = 'planned'
         AND s.session_date BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY s.session_date
       LIMIT 200`,
    );
    reportFindings(ctx, "session-plans.pending-approval", rows);
  };

const draftPlanReview: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, session_id, updated_at, club_id
       FROM coach_session_plans
       WHERE status = 'draft'
         AND updated_at < now() - interval '7 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(ctx, "session-plans.draft-review", rows);
  };

// ---------------------------------------------------------------------------
// drills
// ---------------------------------------------------------------------------

const drillLibraryReview: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT COALESCE(category, 'uncategorised') AS category,
              COUNT(*)::int AS drill_count
       FROM coach_drills
       WHERE status = 'active'
       GROUP BY COALESCE(category, 'uncategorised')
       ORDER BY drill_count DESC`,
    );
    reportFindings(ctx, "drills.library-review", rows);
  };

const staleDrillReview: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, name, category, updated_at, club_id
       FROM coach_drills
       WHERE status = 'active'
         AND updated_at < now() - interval '180 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(ctx, "drills.stale-drill-review", rows);
  };

// ---------------------------------------------------------------------------
// attendance
// ---------------------------------------------------------------------------

const missingSessionAttendance: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT s.id AS session_id, s.title, s.session_date, s.club_id
       FROM coach_sessions s
       WHERE s.status = 'completed'
         AND s.session_date < CURRENT_DATE
         AND NOT EXISTS (
           SELECT 1 FROM coach_attendance a
           WHERE a.session_id = s.id AND a.club_id = s.club_id
         )
       ORDER BY s.session_date
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "attendance.missing-session-attendance",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// training groups
// ---------------------------------------------------------------------------

const unassignedCoachGroup: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, name, created_at, club_id
       FROM coach_training_groups
       WHERE status = 'active'
         AND coach_id IS NULL
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "training-groups.unassigned-coach", rows);
  };

// ---------------------------------------------------------------------------
// coach assignments
// ---------------------------------------------------------------------------

const pendingAssignmentConfirmation: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT c.id, c.session_id, c.coach_id, c.role, c.created_at,
              s.session_date, s.title AS session_title, c.club_id
       FROM coach_coach_assignments c
       JOIN coach_sessions s
         ON s.club_id = c.club_id AND s.id = c.session_id
       WHERE c.status = 'assigned'
         AND s.status = 'planned'
       ORDER BY s.session_date
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "coach-assignments.pending-confirmation",
      rows,
    );
  };

const unconfirmedAssignmentReview: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT c.id, c.session_id, c.coach_id, s.session_date,
              s.title AS session_title, c.club_id
       FROM coach_coach_assignments c
       JOIN coach_sessions s
         ON s.club_id = c.club_id AND s.id = c.session_id
       WHERE c.status = 'assigned'
         AND s.status = 'planned'
         AND s.session_date BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '2 days'
       ORDER BY s.session_date
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "coach-assignments.unconfirmed-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// development objectives
// ---------------------------------------------------------------------------

const objectiveReviewDue: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, objective, review_on, club_id
       FROM coach_development_objectives
       WHERE status = 'active'
         AND review_on IS NOT NULL
         AND review_on <= CURRENT_DATE + interval '14 days'
       ORDER BY review_on
       LIMIT 200`,
    );
    reportFindings(ctx, "development-objectives.review-due", rows);
  };

// ---------------------------------------------------------------------------
// training programmes
// ---------------------------------------------------------------------------

const programmeEndingSoon: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, start_on, end_on, matchweek_ref, club_id
       FROM coach_training_programmes
       WHERE status = 'active'
         AND end_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '14 days'
       ORDER BY end_on
       LIMIT 200`,
    );
    reportFindings(ctx, "training-programmes.ending-soon", rows);
  };

const staleDraftProgramme: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, start_on, end_on, updated_at, club_id
       FROM coach_training_programmes
       WHERE status = 'draft'
         AND end_on < CURRENT_DATE
       ORDER BY end_on
       LIMIT 200`,
    );
    reportFindings(ctx, "training-programmes.stale-draft", rows);
  };

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: CoachingTrainingJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM coach_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM coach_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: CoachingTrainingJobTaskHandler = async (ctx) => {
  const { createCoachingTrainingEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createCoachingTrainingEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const foreignOutboxDrain: CoachingTrainingJobTaskHandler =
  async (ctx) => {
    const { createCoachingTrainingEventRuntime } = await import(
      "../events/outbox-runtime.ts"
    );
    const { getDatabaseClient } = await import(
      "../../academy-youth-development/database/index.ts"
    );
    const runtime = createCoachingTrainingEventRuntime(
      await getDatabaseClient(),
    );
    const result = await runtime.drainForeign();
    reportCount(
      ctx,
      "maintenance.foreign-outbox-drain.processed",
      result.processed,
    );
    reportCount(
      ctx,
      "maintenance.foreign-outbox-drain.failed",
      result.failed,
    );
    reportCount(
      ctx,
      "maintenance.foreign-outbox-drain.skipped",
      result.skipped,
    );
  };

const auditLogReview: CoachingTrainingJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM coach_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const coachingTrainingJobHandlers: CoachingTrainingJobTaskHandlerMap = {
  "sessions.upcoming-session-reminder": upcomingSessionReminder,
  "sessions.unclosed-session-review": unclosedSessionReview,

  "session-plans.pending-approval": pendingPlanApproval,
  "session-plans.draft-review": draftPlanReview,

  "drills.library-review": drillLibraryReview,
  "drills.stale-drill-review": staleDrillReview,

  "attendance.missing-session-attendance":
    missingSessionAttendance,

  "training-groups.unassigned-coach": unassignedCoachGroup,

  "coach-assignments.pending-confirmation":
    pendingAssignmentConfirmation,
  "coach-assignments.unconfirmed-review":
    unconfirmedAssignmentReview,

  "development-objectives.review-due": objectiveReviewDue,

  "training-programmes.ending-soon": programmeEndingSoon,
  "training-programmes.stale-draft": staleDraftProgramme,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
