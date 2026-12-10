import type {
  SeasonJobTaskHandler,
  SeasonJobTaskHandlerMap,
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
 * Season job handlers.
 *
 * Every registered task performs a real check against the
 * season_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains season_event_outbox
 * through the module event runtime.
 */

const BudgetplansStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_budget_plans
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "budget-plans.stale-record-review", rows);
};

const CalendarentriesStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_calendar_entries
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "calendar-entries.stale-record-review", rows);
};

const InitiativesStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_initiatives
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "initiatives.stale-record-review", rows);
};

const ObjectivesStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_objectives
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "objectives.stale-record-review", rows);
};

const ReviewsStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_reviews
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "reviews.stale-record-review", rows);
};

const SeasonsStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_seasons
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "seasons.stale-record-review", rows);
};

const SquadplansStaleRecordReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM season_squad_plans
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "squad-plans.stale-record-review", rows);
};

const outboxBacklog: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM season_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM season_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: SeasonJobTaskHandler = async (ctx) => {
  const { createSeasonEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createSeasonEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: SeasonJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM season_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const seasonJobHandlers: SeasonJobTaskHandlerMap = {
  "budget-plans.stale-record-review": BudgetplansStaleRecordReview,
  "calendar-entries.stale-record-review": CalendarentriesStaleRecordReview,
  "initiatives.stale-record-review": InitiativesStaleRecordReview,
  "objectives.stale-record-review": ObjectivesStaleRecordReview,
  "reviews.stale-record-review": ReviewsStaleRecordReview,
  "seasons.stale-record-review": SeasonsStaleRecordReview,
  "squad-plans.stale-record-review": SquadplansStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
