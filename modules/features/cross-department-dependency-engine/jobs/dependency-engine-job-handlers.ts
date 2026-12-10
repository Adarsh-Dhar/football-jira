import type {
  DependencyEngineJobTaskHandler,
  DependencyEngineJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";
import { OccurrenceService } from "../services/occurrence.service.ts";
import { createDependencyEngineEventRuntime } from "../events/outbox-runtime.ts";

/**
 * Dependency-engine job handlers.
 *
 * Review/monitor jobs log the records they find; dispatch and
 * retry jobs mutate dep_occurrences through OccurrenceService
 * so every transition emits its outbox event. The outbox
 * relay job drains dep_event_outbox through the module's own
 * event runtime.
 */

// ---------------------------------------------------------------------------
// event-types
// ---------------------------------------------------------------------------

const catalogReview: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT et.id, et.club_id, et.title,
            COUNT(r.id)::int AS active_rule_count
     FROM dep_event_types et
     JOIN dep_dependency_rules r
       ON r.event_type_id = et.id AND r.club_id = et.club_id
     WHERE et.status = 'retired' AND r.status <> 'retired'
     GROUP BY et.id, et.club_id, et.title`,
  );
  reportFindings(ctx, "event-types.catalog-review", rows);
};

const duplicateEventKey: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT club_id, event_key, COUNT(*)::int AS duplicates
       FROM dep_event_types
       WHERE event_key IS NOT NULL
       GROUP BY club_id, event_key
       HAVING COUNT(*) > 1`,
    );
    reportFindings(
      ctx,
      "event-types.duplicate-event-key",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// dependency-rules
// ---------------------------------------------------------------------------

const draftReview: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, event_type_id, created_at
     FROM dep_dependency_rules
     WHERE status = 'draft'
       AND created_at < now() - interval '7 days'
     ORDER BY created_at`,
  );
  reportFindings(ctx, "dependency-rules.draft-review", rows);
};

const orphanedEventType: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT r.id, r.club_id, r.title, r.event_type_id,
              et.status AS event_type_status
       FROM dep_dependency_rules r
       LEFT JOIN dep_event_types et
         ON et.id = r.event_type_id AND et.club_id = r.club_id
       WHERE r.status = 'active'
         AND (r.event_type_id IS NULL
              OR et.id IS NULL
              OR et.status <> 'active')`,
    );
    reportFindings(
      ctx,
      "dependency-rules.orphaned-event-type",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// dependencies
// ---------------------------------------------------------------------------

const staleWaitingReview: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, title, department_id, created_at
       FROM dep_dependencies
       WHERE status = 'waiting'
         AND created_at < now() - interval '14 days'
       ORDER BY created_at`,
    );
    reportFindings(
      ctx,
      "dependencies.stale-waiting-review",
      rows,
    );
  };

const blockedEscalation: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, title, department_id, updated_at
       FROM dep_dependencies
       WHERE status = 'blocked'
       ORDER BY updated_at`,
    );
    reportFindings(
      ctx,
      "dependencies.blocked-escalation",
      rows,
    );
  };

const statusReconciliation: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT club_id, status, COUNT(*)::int AS count
       FROM dep_dependencies
       GROUP BY club_id, status
       ORDER BY club_id, status`,
    );
    reportFindings(
      ctx,
      "dependencies.status-reconciliation",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// occurrences
// ---------------------------------------------------------------------------

async function clubsWithOccurrences(
  db: Awaited<ReturnType<typeof jobDb>>,
  status: string,
): Promise<string[]> {
  const rows = await queryRows(
    db,
    `SELECT DISTINCT club_id FROM dep_occurrences
     WHERE status = $1`,
    [status],
  );
  return rows
    .map((row) => row.club_id)
    .filter((id): id is string => typeof id === "string");
}

const pendingDispatch: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const service = new OccurrenceService(db);
    let dispatched = 0;

    for (const clubId of await clubsWithOccurrences(db, "received")) {
      dispatched += await service.dispatchPending(clubId, 200);
    }

    reportCount(ctx, "occurrences.pending-dispatch", dispatched);
  };

const failedRetry: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const service = new OccurrenceService(db);
  let retried = 0;

  for (const clubId of await clubsWithOccurrences(db, "failed")) {
    retried += await service.retryFailed(clubId, 200);
  }

  reportCount(ctx, "occurrences.failed-retry", retried);
};

const backlogMonitor: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, occurred_at, created_at
     FROM dep_occurrences
     WHERE status = 'received'
       AND created_at < now() - interval '1 hour'
     ORDER BY created_at`,
  );
  reportFindings(ctx, "occurrences.backlog-monitor", rows);
};

// ---------------------------------------------------------------------------
// integrations
// ---------------------------------------------------------------------------

const outboxDispatch: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const runtime = createDependencyEngineEventRuntime(db);
  const own = await runtime.relay.runOnce(100);
  const foreign = await runtime.drainForeign();

  ctx.logger.info("integrations.outbox-dispatch", {
    processed: own.processed,
    failed: own.failed,
    foreignProcessed: foreign.processed,
    foreignFailed: foreign.failed,
  });
};

const outboxHealth: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const stale = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count
     FROM dep_event_outbox
     WHERE status = 'pending'
       AND next_attempt_at < now() - interval '5 minutes'`,
  );
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count
     FROM dep_event_outbox
     WHERE status = 'pending'`,
  );

  reportCount(ctx, "integrations.outbox-health pending", pending);
  if (stale > 0) {
    ctx.logger.warn(
      "integrations.outbox-health stale pending events",
      { stale },
    );
  }
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const auditRetention: DependencyEngineJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count
     FROM dep_audit_logs
     WHERE created_at < now() - interval '90 days'`,
  );
  reportCount(ctx, "maintenance.audit-retention eligible", count);
};

const staleOccurrenceReview: DependencyEngineJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const count = await queryCount(
      db,
      `SELECT COUNT(*)::int AS count
       FROM dep_occurrences
       WHERE status = 'received'
         AND created_at < now() - interval '30 days'`,
    );
    reportCount(
      ctx,
      "maintenance.stale-occurrence-review eligible",
      count,
    );
  };

export const dependencyEngineJobHandlers: DependencyEngineJobTaskHandlerMap = {
  "event-types.catalog-review": catalogReview,
  "event-types.duplicate-event-key": duplicateEventKey,

  "dependency-rules.draft-review": draftReview,
  "dependency-rules.orphaned-event-type": orphanedEventType,

  "dependencies.stale-waiting-review": staleWaitingReview,
  "dependencies.blocked-escalation": blockedEscalation,
  "dependencies.status-reconciliation": statusReconciliation,

  "occurrences.pending-dispatch": pendingDispatch,
  "occurrences.failed-retry": failedRetry,
  "occurrences.backlog-monitor": backlogMonitor,

  "integrations.outbox-dispatch": outboxDispatch,
  "integrations.outbox-health": outboxHealth,

  "maintenance.audit-retention": auditRetention,
  "maintenance.stale-occurrence-review": staleOccurrenceReview,
};
