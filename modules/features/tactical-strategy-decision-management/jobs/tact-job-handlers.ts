import type {
  TactJobTaskHandler,
  TactJobTaskHandlerMap,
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
 * Tact job handlers.
 *
 * Every registered task performs a real check against the
 * tact_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains tact_event_outbox
 * through the module event runtime.
 */

// ---------------------------------------------------------------------------
// game plans
// ---------------------------------------------------------------------------

const upcomingFixturePlanReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id, p.title, p.status, p.fixture_id, p.club_id,
            f.kickoff_at, f.opponent
     FROM tact_game_plans p
     LEFT JOIN fixt_fixtures f ON f.id = p.fixture_id
     WHERE p.fixture_id IS NOT NULL
       AND f.kickoff_at BETWEEN now() AND now() + interval '7 days'
     ORDER BY f.kickoff_at`,
  );
  reportFindings(ctx, "game-plans.upcoming-fixture-plan-review", rows);
};

const staleDraftReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, fixture_id, updated_at, club_id
     FROM tact_game_plans
     WHERE status = 'draft'
       AND updated_at < now() - interval '14 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "game-plans.stale-draft-review", rows);
};

const unapprovedPlanReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id, p.title, f.kickoff_at, f.opponent, p.club_id
     FROM tact_game_plans p
     JOIN fixt_fixtures f ON f.id = p.fixture_id
     WHERE p.status = 'draft'
       AND f.kickoff_at BETWEEN now() AND now() + interval '48 hours'
     ORDER BY f.kickoff_at
     LIMIT 200`,
  );
  reportFindings(ctx, "game-plans.unapproved-plan-review", rows);
};

// ---------------------------------------------------------------------------
// formations
// ---------------------------------------------------------------------------

const retiredFormationReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT fo.id, fo.name, fo.updated_at, fo.club_id,
            COUNT(p.id)::int AS referencing_plans
     FROM tact_formations fo
     LEFT JOIN tact_game_plans p
       ON p.formation = fo.name AND p.club_id = fo.club_id
     WHERE fo.status = 'retired'
     GROUP BY fo.id, fo.name, fo.updated_at, fo.club_id
     HAVING COUNT(p.id) > 0
     LIMIT 200`,
  );
  reportFindings(ctx, "formations.retired-formation-review", rows);
};

// ---------------------------------------------------------------------------
// set pieces
// ---------------------------------------------------------------------------

const libraryReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT club_id, COUNT(*)::int AS piece_count,
            MAX(updated_at) AS last_updated
     FROM tact_set_pieces
     GROUP BY club_id
     ORDER BY last_updated NULLS FIRST`,
  );
  reportFindings(ctx, "set-pieces.library-review", rows);
};

// ---------------------------------------------------------------------------
// opposition analyses
// ---------------------------------------------------------------------------

const missingAnalysis: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT f.id AS fixture_id, f.opponent, f.kickoff_at,
            f.club_id
     FROM fixt_fixtures f
     WHERE f.status = 'scheduled'
       AND f.kickoff_at BETWEEN now() AND now() + interval '7 days'
       AND NOT EXISTS (
         SELECT 1 FROM tact_opposition_analyses a
         WHERE a.fixture_id = f.id
       )
     ORDER BY f.kickoff_at
     LIMIT 200`,
  );
  reportFindings(ctx, "opposition-analyses.missing-analysis", rows);
};

const staleAnalysisReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT a.id, a.opponent, a.fixture_id, a.updated_at, a.club_id
     FROM tact_opposition_analyses a
     JOIN fixt_fixtures f ON f.id = a.fixture_id
     WHERE a.updated_at < now() - interval '30 days'
       AND f.kickoff_at > now()
     ORDER BY a.updated_at
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "opposition-analyses.stale-analysis-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// player roles
// ---------------------------------------------------------------------------

const uncoveredPlanReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id, p.title, p.fixture_id, p.club_id
     FROM tact_game_plans p
     WHERE p.status = 'approved'
       AND NOT EXISTS (
         SELECT 1 FROM tact_player_roles r
         WHERE r.game_plan_id = p.id
       )
     ORDER BY p.updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "player-roles.uncovered-plan-review", rows);
};

// ---------------------------------------------------------------------------
// lineups
// ---------------------------------------------------------------------------

const unconfirmedLineupReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT l.id, l.game_plan_id, l.updated_at, l.club_id,
            f.kickoff_at, f.opponent
     FROM tact_lineups l
     JOIN tact_game_plans p ON p.id = l.game_plan_id
     JOIN fixt_fixtures f ON f.id = p.fixture_id
     WHERE l.status = 'draft'
       AND f.kickoff_at BETWEEN now() AND now() + interval '48 hours'
     ORDER BY f.kickoff_at
     LIMIT 200`,
  );
  reportFindings(ctx, "lineups.unconfirmed-lineup-review", rows);
};

const missingLineupReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT f.id AS fixture_id, f.opponent, f.kickoff_at,
            p.id AS game_plan_id, f.club_id
     FROM fixt_fixtures f
     JOIN tact_game_plans p
       ON p.fixture_id = f.id AND p.status = 'approved'
     WHERE f.status = 'scheduled'
       AND f.kickoff_at BETWEEN now() AND now() + interval '7 days'
       AND NOT EXISTS (
         SELECT 1 FROM tact_lineups l
         WHERE l.game_plan_id = p.id
       )
     ORDER BY f.kickoff_at
     LIMIT 200`,
  );
  reportFindings(ctx, "lineups.missing-lineup-review", rows);
};

// ---------------------------------------------------------------------------
// video sessions
// ---------------------------------------------------------------------------

const upcomingSessionReminder: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, scheduled_at, audience, club_id
     FROM tact_video_sessions
     WHERE status = 'planned'
       AND scheduled_at BETWEEN now() AND now() + interval '48 hours'
     ORDER BY scheduled_at`,
  );
  reportFindings(
    ctx,
    "video-sessions.upcoming-session-reminder",
    rows,
  );
};

const stalePlannedReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, scheduled_at, updated_at, club_id
     FROM tact_video_sessions
     WHERE status = 'planned'
       AND scheduled_at IS NOT NULL
       AND scheduled_at < now() - interval '7 days'
     ORDER BY scheduled_at
     LIMIT 200`,
  );
  reportFindings(ctx, "video-sessions.stale-planned-review", rows);
};

// ---------------------------------------------------------------------------
// decisions
// ---------------------------------------------------------------------------

const pendingDecisionReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, created_at, updated_at, club_id
     FROM tact_decisions
     WHERE status = 'proposed'
       AND created_at < now() - interval '14 days'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "decisions.pending-decision-review", rows);
};

// ---------------------------------------------------------------------------
// decision options
// ---------------------------------------------------------------------------

const optionlessDecisionReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT d.id, d.title, d.created_at, d.club_id
     FROM tact_decisions d
     WHERE d.status = 'proposed'
       AND NOT EXISTS (
         SELECT 1 FROM tact_decision_options o
         WHERE o.decision_id = d.id
       )
     ORDER BY d.created_at
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "decision-options.optionless-decision-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM tact_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM tact_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: TactJobTaskHandler = async (ctx) => {
  const { createTactEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createTactEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: TactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM tact_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const tactJobHandlers: TactJobTaskHandlerMap = {
  "game-plans.upcoming-fixture-plan-review":
    upcomingFixturePlanReview,
  "game-plans.stale-draft-review": staleDraftReview,
  "game-plans.unapproved-plan-review": unapprovedPlanReview,

  "formations.retired-formation-review": retiredFormationReview,

  "set-pieces.library-review": libraryReview,

  "opposition-analyses.missing-analysis": missingAnalysis,
  "opposition-analyses.stale-analysis-review": staleAnalysisReview,

  "player-roles.uncovered-plan-review": uncoveredPlanReview,

  "lineups.unconfirmed-lineup-review": unconfirmedLineupReview,
  "lineups.missing-lineup-review": missingLineupReview,

  "video-sessions.upcoming-session-reminder":
    upcomingSessionReminder,
  "video-sessions.stale-planned-review": stalePlannedReview,

  "decisions.pending-decision-review": pendingDecisionReview,

  "decision-options.optionless-decision-review":
    optionlessDecisionReview,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
