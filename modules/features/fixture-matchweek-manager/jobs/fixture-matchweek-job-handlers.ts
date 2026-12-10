import type {
  FixtureMatchweekJobTaskHandler,
  FixtureMatchweekJobTaskHandlerMap,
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
 * Fixture-matchweek job handlers.
 *
 * Every registered task performs a real check against the
 * fixt_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains fixt_event_outbox
 * through the module event runtime.
 */

// ---------------------------------------------------------------------------
// competitions
// ---------------------------------------------------------------------------

const calendarReview: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT c.id, c.name, c.season, c.status, c.club_id,
            (SELECT COUNT(*)::int FROM fixt_fixtures f
              WHERE f.competition_id = c.id) AS fixture_count
     FROM fixt_competitions c
     WHERE c.status = 'active'
     ORDER BY c.season DESC, c.name`,
  );
  reportFindings(ctx, "competitions.calendar-review", rows);
};

const seasonRolloverReview: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, name, season, status, club_id
       FROM fixt_competitions
       WHERE status = 'completed'
         AND updated_at < now() - interval '30 days'
       ORDER BY updated_at
       LIMIT 100`,
    );
    reportFindings(
      ctx,
      "competitions.season-rollover-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// fixtures
// ---------------------------------------------------------------------------

const upcomingFixtureReminder: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, opponent, kickoff_at, venue, club_id
       FROM fixt_fixtures
       WHERE status = 'scheduled'
         AND kickoff_at BETWEEN now() AND now() + interval '48 hours'
       ORDER BY kickoff_at`,
    );
    reportFindings(
      ctx,
      "fixtures.upcoming-fixture-reminder",
      rows,
    );
  };

const staleFixtureReview: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, opponent, kickoff_at, club_id
       FROM fixt_fixtures
       WHERE status = 'scheduled'
         AND kickoff_at < now() - interval '24 hours'
       ORDER BY kickoff_at
       LIMIT 200`,
    );
    reportFindings(ctx, "fixtures.stale-fixture-review", rows);
  };

const postponedFixtureReview: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, opponent, kickoff_at, updated_at, club_id
       FROM fixt_fixtures
       WHERE status = 'postponed'
         AND updated_at < now() - interval '7 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "fixtures.postponed-fixture-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// matchweeks
// ---------------------------------------------------------------------------

const upcomingMatchweek: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, label, starts_on, ends_on, club_id
       FROM fixt_matchweeks
       WHERE status = 'planning'
         AND starts_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
       ORDER BY starts_on`,
    );
    reportFindings(ctx, "matchweeks.upcoming-matchweek", rows);
  };

const unclosedMatchweek: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, label, starts_on, ends_on, status, club_id
       FROM fixt_matchweeks
       WHERE status IN ('planning', 'active')
         AND ends_on < CURRENT_DATE
       ORDER BY ends_on
       LIMIT 100`,
    );
    reportFindings(ctx, "matchweeks.unclosed-matchweek", rows);
  };

// ---------------------------------------------------------------------------
// matchweek tasks
// ---------------------------------------------------------------------------

const taskDueSoon: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, matchweek_id, title, due_at, club_id
     FROM fixt_matchweek_tasks
     WHERE status = 'open'
       AND due_at BETWEEN now() AND now() + interval '24 hours'
     ORDER BY due_at`,
  );
  reportFindings(ctx, "matchweek-tasks.due-soon", rows);
};

const taskOverdue: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, matchweek_id, title, due_at, club_id
     FROM fixt_matchweek_tasks
     WHERE status IN ('open', 'blocked')
       AND due_at IS NOT NULL
       AND due_at < now()
     ORDER BY due_at
     LIMIT 200`,
  );
  reportFindings(ctx, "matchweek-tasks.overdue", rows);
};

// ---------------------------------------------------------------------------
// kickoff changes
// ---------------------------------------------------------------------------

const kickoffPendingReview: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT k.id, k.fixture_id, k.previous_kickoff,
              k.new_kickoff, k.reason, k.created_at, k.club_id
       FROM fixt_kickoff_changes k
       WHERE k.status = 'proposed'
       ORDER BY k.created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "kickoff-changes.pending-review",
      rows,
    );
  };

const kickoffStaleProposal: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, fixture_id, new_kickoff, created_at, club_id
       FROM fixt_kickoff_changes
       WHERE status = 'proposed'
         AND created_at < now() - interval '72 hours'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "kickoff-changes.stale-proposal",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// matchday squads
// ---------------------------------------------------------------------------

const squadPendingApproval: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT s.id, s.fixture_id, s.player_id, s.status,
              s.created_at, s.club_id
       FROM fixt_matchday_squads s
       WHERE s.approval_status = 'pending'
       ORDER BY s.created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "matchday-squads.pending-approval",
      rows,
    );
  };

const squadUnsubmittedSelection: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT f.id AS fixture_id, f.opponent, f.kickoff_at,
              f.club_id
       FROM fixt_fixtures f
       WHERE f.status = 'scheduled'
         AND f.kickoff_at BETWEEN now()
             AND now() + interval '48 hours'
         AND NOT EXISTS (
           SELECT 1 FROM fixt_matchday_squads s
           WHERE s.fixture_id = f.id
             AND s.approval_status = 'approved'
         )
       ORDER BY f.kickoff_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "matchday-squads.unsubmitted-selection",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// match reports
// ---------------------------------------------------------------------------

const missingFinalReport: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT f.id AS fixture_id, f.opponent, f.kickoff_at,
              f.club_id
       FROM fixt_fixtures f
       WHERE f.status = 'played'
         AND f.updated_at < now() - interval '24 hours'
         AND NOT EXISTS (
           SELECT 1 FROM fixt_match_reports r
           WHERE r.fixture_id = f.id AND r.status = 'final'
         )
       ORDER BY f.kickoff_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "match-reports.missing-final",
      rows,
    );
  };

const draftReportReview: FixtureMatchweekJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, fixture_id, updated_at, club_id
       FROM fixt_match_reports
       WHERE status = 'draft'
         AND updated_at < now() - interval '7 days'
       ORDER BY updated_at
       LIMIT 200`,
    );
    reportFindings(ctx, "match-reports.draft-review", rows);
  };

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fixt_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fixt_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const { createFixtureMatchweekEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createFixtureMatchweekEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
  const foreign = await runtime.drainForeign();
  reportCount(ctx, "maintenance.outbox-dispatch.foreign_processed", foreign.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.foreign_failed", foreign.failed);
};

const auditLogReview: FixtureMatchweekJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fixt_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const fixtureMatchweekJobHandlers: FixtureMatchweekJobTaskHandlerMap = {
  "competitions.calendar-review": calendarReview,
  "competitions.season-rollover-review": seasonRolloverReview,

  "fixtures.upcoming-fixture-reminder": upcomingFixtureReminder,
  "fixtures.stale-fixture-review": staleFixtureReview,
  "fixtures.postponed-fixture-review": postponedFixtureReview,

  "matchweeks.upcoming-matchweek": upcomingMatchweek,
  "matchweeks.unclosed-matchweek": unclosedMatchweek,

  "matchweek-tasks.due-soon": taskDueSoon,
  "matchweek-tasks.overdue": taskOverdue,

  "kickoff-changes.pending-review": kickoffPendingReview,
  "kickoff-changes.stale-proposal": kickoffStaleProposal,

  "matchday-squads.pending-approval": squadPendingApproval,
  "matchday-squads.unsubmitted-selection":
    squadUnsubmittedSelection,

  "match-reports.missing-final": missingFinalReport,
  "match-reports.draft-review": draftReportReview,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
