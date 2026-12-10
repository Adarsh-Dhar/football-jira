import type {
  SquadJobTaskHandler,
  SquadJobTaskHandlerMap,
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
 * Squad-player-coordination job handlers.
 *
 * Every registered task performs a real check against the
 * squad_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains squad_event_outbox
 * through the module event runtime plus the foreign
 * injury/eligibility/contracts outboxes.
 */

// ---------------------------------------------------------------------------
// players
// ---------------------------------------------------------------------------

const inactivePlayerReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, full_name, squad_number, status, updated_at, club_id
     FROM squad_players
     WHERE status = 'inactive'
       AND updated_at < now() - interval '90 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "players.inactive-review", rows);
};

const departedNumberReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, full_name, squad_number, club_id
     FROM squad_players
     WHERE status = 'departed' AND squad_number IS NOT NULL
     ORDER BY full_name
     LIMIT 200`,
  );
  reportFindings(ctx, "players.departed-number-review", rows);
};

// ---------------------------------------------------------------------------
// squads
// ---------------------------------------------------------------------------

const seasonRolloverReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT s.id, s.name, s.season, s.squad_type, s.status,
            s.club_id,
            (SELECT COUNT(*)::int FROM squad_memberships m
              WHERE m.squad_id = s.id AND m.status = 'active')
              AS active_members
     FROM squad_squads s
     WHERE s.status = 'active'
     ORDER BY s.season DESC, s.name`,
  );
  reportFindings(ctx, "squads.season-rollover-review", rows);
};

const archivedSquadCleanup: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT s.id, s.name, s.season, s.club_id,
            (SELECT COUNT(*)::int FROM squad_memberships m
              WHERE m.squad_id = s.id AND m.status = 'active')
              AS lingering_memberships
     FROM squad_squads s
     WHERE s.status = 'archived'
       AND EXISTS (
         SELECT 1 FROM squad_memberships m
         WHERE m.squad_id = s.id AND m.status = 'active'
       )
     ORDER BY s.updated_at
     LIMIT 100`,
  );
  reportFindings(ctx, "squads.archived-cleanup", rows);
};

// ---------------------------------------------------------------------------
// memberships
// ---------------------------------------------------------------------------

const emptySquadReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT s.id, s.name, s.season, s.club_id
     FROM squad_squads s
     WHERE s.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM squad_memberships m
         WHERE m.squad_id = s.id AND m.status = 'active'
       )
     ORDER BY s.name
     LIMIT 200`,
  );
  reportFindings(ctx, "memberships.empty-squads", rows);
};

const multiSquadReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT m.player_id, COUNT(*)::int AS active_squads,
            string_agg(m.squad_id::text, ', ') AS squad_ids,
            m.club_id
     FROM squad_memberships m
     WHERE m.status = 'active'
     GROUP BY m.club_id, m.player_id
     HAVING COUNT(*) > 1
     LIMIT 200`,
  );
  reportFindings(ctx, "memberships.multi-squad-review", rows);
};

// ---------------------------------------------------------------------------
// availability
// ---------------------------------------------------------------------------

const longTermUnavailable: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT a.id, a.player_id, a.availability_status,
            a.source_module, a.effective_from, a.club_id
     FROM squad_availability a
     WHERE a.status = 'current'
       AND a.availability_status = 'unavailable'
       AND a.effective_from < CURRENT_DATE - interval '60 days'
     ORDER BY a.effective_from
     LIMIT 200`,
  );
  reportFindings(ctx, "availability.long-term-unavailable", rows);
};

const staleCurrentAvailability: SquadJobTaskHandler = async (
  ctx,
) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, availability_status, source_module,
            effective_from, club_id
     FROM squad_availability
     WHERE status = 'current'
       AND effective_from < CURRENT_DATE - interval '180 days'
     ORDER BY effective_from
     LIMIT 200`,
  );
  reportFindings(ctx, "availability.stale-current", rows);
};

// ---------------------------------------------------------------------------
// selections
// ---------------------------------------------------------------------------

const pendingApproval: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, fixture_id, player_id, selection_type,
            created_at, club_id
     FROM squad_selections
     WHERE status = 'proposed'
       AND created_at < now() - interval '24 hours'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "selections.pending-approval", rows);
};

const staleProposedSelection: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, fixture_id, player_id, created_at, club_id
     FROM squad_selections
     WHERE status = 'proposed'
       AND created_at < now() - interval '7 days'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "selections.stale-proposed", rows);
};

// ---------------------------------------------------------------------------
// onboarding tasks
// ---------------------------------------------------------------------------

const openAgingTasks: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, department, title, created_at, club_id
     FROM squad_onboarding_tasks
     WHERE status = 'open'
       AND created_at < now() - interval '14 days'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "onboarding-tasks.open-aging", rows);
};

const blockedTaskReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, department, title, updated_at, club_id
     FROM squad_onboarding_tasks
     WHERE status = 'blocked'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "onboarding-tasks.blocked-review", rows);
};

// ---------------------------------------------------------------------------
// calendars
// ---------------------------------------------------------------------------

const upcomingSchedule: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, title, starts_at, club_id
     FROM squad_calendars
     WHERE starts_at BETWEEN now() AND now() + interval '7 days'
     ORDER BY starts_at
     LIMIT 500`,
  );
  reportFindings(ctx, "calendars.upcoming-week", rows);
};

const inactivePlayerCalendar: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT c.id, c.player_id, c.title, c.starts_at, c.club_id,
            p.status AS player_status
     FROM squad_calendars c
     JOIN squad_players p
       ON p.club_id = c.club_id AND p.id = c.player_id
     WHERE p.status IN ('inactive', 'departed')
       AND c.starts_at >= now()
     ORDER BY c.starts_at
     LIMIT 200`,
  );
  reportFindings(ctx, "calendars.inactive-player", rows);
};

// ---------------------------------------------------------------------------
// emergency contacts
// ---------------------------------------------------------------------------

const missingEmergencyContact: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id AS player_id, p.full_name, p.club_id
     FROM squad_players p
     WHERE p.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM squad_emergency_contacts e
         WHERE e.club_id = p.club_id AND e.player_id = p.id
       )
     ORDER BY p.full_name
     LIMIT 200`,
  );
  reportFindings(ctx, "emergency-contacts.missing", rows);
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM squad_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM squad_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: SquadJobTaskHandler = async (ctx) => {
  const { createSquadEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createSquadEventRuntime(
    await getDatabaseClient(),
  );
  const local = await runtime.relay.runOnce(50);
  const foreign = await runtime.drainForeign();
  reportCount(
    ctx,
    "maintenance.outbox-dispatch.processed",
    local.processed + foreign.processed,
  );
  reportCount(
    ctx,
    "maintenance.outbox-dispatch.failed",
    local.failed + foreign.failed,
  );
};

const auditLogReview: SquadJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM squad_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const squadJobHandlers: SquadJobTaskHandlerMap = {
  "players.inactive-review": inactivePlayerReview,
  "players.departed-number-review": departedNumberReview,

  "squads.season-rollover-review": seasonRolloverReview,
  "squads.archived-cleanup": archivedSquadCleanup,

  "memberships.empty-squads": emptySquadReview,
  "memberships.multi-squad-review": multiSquadReview,

  "availability.long-term-unavailable": longTermUnavailable,
  "availability.stale-current": staleCurrentAvailability,

  "selections.pending-approval": pendingApproval,
  "selections.stale-proposed": staleProposedSelection,

  "onboarding-tasks.open-aging": openAgingTasks,
  "onboarding-tasks.blocked-review": blockedTaskReview,

  "calendars.upcoming-week": upcomingSchedule,
  "calendars.inactive-player": inactivePlayerCalendar,

  "emergency-contacts.missing": missingEmergencyContact,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
