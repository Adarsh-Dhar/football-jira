import type {
  PerfSportsScienceJobTaskHandler,
  PerfSportsScienceJobTaskHandlerMap,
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
 * Player-performance & sports-science job handlers.
 *
 * Every registered task performs a real check against the
 * perf_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains perf_event_outbox
 * through the module event runtime.
 *
 * Sensor analysis and specialist load/fatigue calculations
 * stay in dedicated sports-science systems; these jobs only
 * observe the authorised summaries this module stores.
 */

// ---------------------------------------------------------------------------
// gps imports
// ---------------------------------------------------------------------------

const pendingGpsImports: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, source, session_ref, created_at, club_id
       FROM perf_gps_imports
       WHERE status = 'pending'
         AND created_at < now() - interval '1 hour'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "gps-imports.pending-review", rows);
  };

const failedGpsImports: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, source, session_ref, updated_at, club_id
       FROM perf_gps_imports
       WHERE status = 'failed'
         AND updated_at > now() - interval '7 days'
       ORDER BY updated_at DESC
       LIMIT 200`,
    );
    reportFindings(ctx, "gps-imports.failed-review", rows);
  };

// ---------------------------------------------------------------------------
// training loads
// ---------------------------------------------------------------------------

const recentLoadIngestion: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const count = await queryCount(
      db,
      `SELECT COUNT(*)::text AS count FROM perf_training_loads
       WHERE created_at > now() - interval '24 hours'`,
    );
    reportCount(ctx, "training-loads.recent-ingestion", count);
  };

const weeklyLoadCoverage: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT club_id, COUNT(DISTINCT player_id)::int AS players
       FROM perf_training_loads
       WHERE load_date >= CURRENT_DATE - interval '7 days'
       GROUP BY club_id
       ORDER BY players DESC`,
    );
    reportFindings(ctx, "training-loads.weekly-coverage", rows);
  };

// ---------------------------------------------------------------------------
// workload alerts
// ---------------------------------------------------------------------------

const openWorkloadAlerts: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, alert_type, raised_at, status, club_id
       FROM perf_workload_alerts
       WHERE status IN ('open', 'acknowledged')
       ORDER BY raised_at DESC NULLS LAST
       LIMIT 200`,
    );
    reportFindings(ctx, "workload-alerts.open-review", rows);
  };

const staleWorkloadAlerts: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, alert_type, raised_at, status, club_id
       FROM perf_workload_alerts
       WHERE status = 'open'
         AND COALESCE(raised_at, created_at) < now() - interval '48 hours'
       ORDER BY COALESCE(raised_at, created_at)
       LIMIT 200`,
    );
    reportFindings(ctx, "workload-alerts.stale-open", rows);
  };

// ---------------------------------------------------------------------------
// fitness tests
// ---------------------------------------------------------------------------

const upcomingFitnessTests: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, test_name, scheduled_on, club_id
       FROM perf_fitness_tests
       WHERE status = 'planned'
         AND scheduled_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY scheduled_on`,
    );
    reportFindings(ctx, "fitness-tests.upcoming-tests", rows);
  };

const uncompletedFitnessTests: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, test_name, scheduled_on, club_id
       FROM perf_fitness_tests
       WHERE status = 'planned'
         AND scheduled_on IS NOT NULL
         AND scheduled_on < CURRENT_DATE
       ORDER BY scheduled_on
       LIMIT 200`,
    );
    reportFindings(ctx, "fitness-tests.uncompleted", rows);
  };

// ---------------------------------------------------------------------------
// fitness results
// ---------------------------------------------------------------------------

const missingFitnessResults: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT t.id AS test_id, t.test_name, t.scheduled_on, t.club_id
       FROM perf_fitness_tests t
       WHERE t.status = 'completed'
         AND NOT EXISTS (
           SELECT 1 FROM perf_fitness_results r
           WHERE r.test_id = t.id
         )
       ORDER BY t.scheduled_on DESC NULLS LAST
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "fitness-results.missing-for-completed-tests",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// programmes
// ---------------------------------------------------------------------------

const activeProgrammeReview: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, title, start_on, updated_at, club_id
       FROM perf_programmes
       WHERE status = 'active'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(ctx, "programmes.active-review", rows);
  };

// ---------------------------------------------------------------------------
// objectives
// ---------------------------------------------------------------------------

const objectivesReviewDue: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, title, review_on, club_id
       FROM perf_objectives
       WHERE status = 'active'
         AND review_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY review_on`,
    );
    reportFindings(ctx, "objectives.review-due", rows);
  };

const objectivesOverdueReview: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, title, review_on, club_id
       FROM perf_objectives
       WHERE status = 'active'
         AND review_on IS NOT NULL
         AND review_on < CURRENT_DATE
       ORDER BY review_on
       LIMIT 200`,
    );
    reportFindings(ctx, "objectives.overdue-review", rows);
  };

// ---------------------------------------------------------------------------
// review meetings
// ---------------------------------------------------------------------------

const upcomingReviewMeetings: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, meeting_on, club_id
       FROM perf_review_meetings
       WHERE status = 'scheduled'
         AND meeting_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY meeting_on`,
    );
    reportFindings(ctx, "review-meetings.upcoming", rows);
  };

const unheldReviewMeetings: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, meeting_on, club_id
       FROM perf_review_meetings
       WHERE status = 'scheduled'
         AND meeting_on < CURRENT_DATE
       ORDER BY meeting_on
       LIMIT 200`,
    );
    reportFindings(ctx, "review-meetings.unheld", rows);
  };

// ---------------------------------------------------------------------------
// recovery activities
// ---------------------------------------------------------------------------

const upcomingRecoveryActivities: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, activity, scheduled_at, club_id
       FROM perf_recovery_activities
       WHERE status = 'scheduled'
         AND scheduled_at BETWEEN now()
             AND now() + interval '48 hours'
       ORDER BY scheduled_at`,
    );
    reportFindings(
      ctx,
      "recovery-activities.upcoming",
      rows,
    );
  };

const staleRecoveryActivities: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, activity, scheduled_at, club_id
       FROM perf_recovery_activities
       WHERE status = 'scheduled'
         AND scheduled_at IS NOT NULL
         AND scheduled_at < now() - interval '24 hours'
       ORDER BY scheduled_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "recovery-activities.stale-scheduled",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// match summaries
// ---------------------------------------------------------------------------

const summariesMissingRef: PerfSportsScienceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, fixture_id, player_id, created_at, club_id
       FROM perf_match_summaries
       WHERE summary_ref IS NULL
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "match-summaries.pending-ref", rows);
  };

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: PerfSportsScienceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM perf_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM perf_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: PerfSportsScienceJobTaskHandler = async (ctx) => {
  const { createPerfSportsScienceEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createPerfSportsScienceEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: PerfSportsScienceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM perf_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const perfSportsScienceJobHandlers: PerfSportsScienceJobTaskHandlerMap = {
  "gps-imports.pending-review": pendingGpsImports,
  "gps-imports.failed-review": failedGpsImports,

  "training-loads.recent-ingestion": recentLoadIngestion,
  "training-loads.weekly-coverage": weeklyLoadCoverage,

  "workload-alerts.open-review": openWorkloadAlerts,
  "workload-alerts.stale-open": staleWorkloadAlerts,

  "fitness-tests.upcoming-tests": upcomingFitnessTests,
  "fitness-tests.uncompleted": uncompletedFitnessTests,

  "fitness-results.missing-for-completed-tests":
    missingFitnessResults,

  "programmes.active-review": activeProgrammeReview,

  "objectives.review-due": objectivesReviewDue,
  "objectives.overdue-review": objectivesOverdueReview,

  "review-meetings.upcoming": upcomingReviewMeetings,
  "review-meetings.unheld": unheldReviewMeetings,

  "recovery-activities.upcoming": upcomingRecoveryActivities,
  "recovery-activities.stale-scheduled": staleRecoveryActivities,

  "match-summaries.pending-ref": summariesMissingRef,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
