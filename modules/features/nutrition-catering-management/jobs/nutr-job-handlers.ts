import type {
  NutrJobTaskHandler,
  NutrJobTaskHandlerMap,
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
 * Nutr job handlers.
 *
 * Every registered task performs a real check against the
 * nutr_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains nutr_event_outbox
 * through the module event runtime.
 */

const CateringordersStaleRecordReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM nutr_catering_orders
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "catering-orders.stale-record-review", rows);
};

const DietaryrequirementsRecordCount: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_dietary_requirements`,
  );
  reportCount(ctx, "dietary-requirements.record-count.weekly", count);
};

const FeedbackRecordCount: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_feedback`,
  );
  reportCount(ctx, "feedback.record-count.weekly", count);
};

const MatchdaycateringStaleRecordReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM nutr_matchday_catering
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "matchday-catering.stale-record-review", rows);
};

const MealplansStaleRecordReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM nutr_meal_plans
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "meal-plans.stale-record-review", rows);
};

const MenusStaleRecordReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM nutr_menus
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "menus.stale-record-review", rows);
};

const StockitemsRecordCount: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_stock_items`,
  );
  reportCount(ctx, "stock-items.record-count.weekly", count);
};

const SupplementapprovalsStaleRecordReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM nutr_supplement_approvals
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "supplement-approvals.stale-record-review", rows);
};

const outboxBacklog: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: NutrJobTaskHandler = async (ctx) => {
  const { createNutrEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createNutrEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: NutrJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM nutr_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: NutrJobTaskHandler = async (ctx) => {
  const { createNutrEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createNutrEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const nutrJobHandlers: NutrJobTaskHandlerMap = {
  "catering-orders.stale-record-review": CateringordersStaleRecordReview,
  "dietary-requirements.record-count": DietaryrequirementsRecordCount,
  "feedback.record-count": FeedbackRecordCount,
  "matchday-catering.stale-record-review": MatchdaycateringStaleRecordReview,
  "meal-plans.stale-record-review": MealplansStaleRecordReview,
  "menus.stale-record-review": MenusStaleRecordReview,
  "stock-items.record-count": StockitemsRecordCount,
  "supplement-approvals.stale-record-review": SupplementapprovalsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
