import type {
  KitJobTaskHandler,
  KitJobTaskHandlerMap,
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
 * Kit job handlers.
 *
 * Every registered task performs a real check against the
 * kit_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains kit_event_outbox
 * through the module event runtime.
 */

const IssuesStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_issues
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "issues.stale-record-review", rows);
};

const ItemsStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_items
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "items.stale-record-review", rows);
};

const LaundrybatchesStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_laundry_batches
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "laundry-batches.stale-record-review", rows);
};

const MatchdaykitplansStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_matchday_kit_plans
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "matchday-kit-plans.stale-record-review", rows);
};

const OrdersStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_orders
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "orders.stale-record-review", rows);
};

const ReadinesschecklistsStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_readiness_checklists
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "readiness-checklists.stale-record-review", rows);
};

const RepairsStaleRecordReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM kit_repairs
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "repairs.stale-record-review", rows);
};

const StocklevelsRecordCount: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM kit_stock_levels`,
  );
  reportCount(ctx, "stock-levels.record-count.weekly", count);
};

const outboxBacklog: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM kit_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM kit_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: KitJobTaskHandler = async (ctx) => {
  const { createKitEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createKitEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: KitJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM kit_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: KitJobTaskHandler = async (ctx) => {
  const { createKitEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createKitEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const kitJobHandlers: KitJobTaskHandlerMap = {
  "issues.stale-record-review": IssuesStaleRecordReview,
  "items.stale-record-review": ItemsStaleRecordReview,
  "laundry-batches.stale-record-review": LaundrybatchesStaleRecordReview,
  "matchday-kit-plans.stale-record-review": MatchdaykitplansStaleRecordReview,
  "orders.stale-record-review": OrdersStaleRecordReview,
  "readiness-checklists.stale-record-review": ReadinesschecklistsStaleRecordReview,
  "repairs.stale-record-review": RepairsStaleRecordReview,
  "stock-levels.record-count": StocklevelsRecordCount,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
