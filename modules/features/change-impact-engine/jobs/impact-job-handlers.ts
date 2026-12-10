import type {
  ImpactJobTaskHandler,
  ImpactJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { EventOutboxRelay } from "../events/event-outbox.ts";
import { drainForeignOutboxes } from "../events/foreign-outbox.ts";
import type { ImpactDomainEvent } from "../events/event.types.ts";

/**
 * Impact job handlers. Every registered task performs a real
 * check against the module schema: review jobs report the
 * records needing attention, the outbox job drains
 * impact_event_outbox and the cleanup job enforces retention.
 */

// ---------------------------------------------------------------------------
// change-events
// ---------------------------------------------------------------------------

const unassessedReview: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ce.id, ce.club_id, ce.title, ce.change_type,
            ce.source_module, ce.occurred_at, ce.created_at
     FROM impact_change_events ce
     WHERE ce.status = 'detected'
       AND ce.created_at < now() - interval '24 hours'
       AND NOT EXISTS (
         SELECT 1 FROM impact_impact_assessments a
         WHERE a.change_event_id = ce.id
       )
     ORDER BY ce.created_at`,
  );
  reportFindings(ctx, "change-events.unassessed-review", rows);
};

const staleActionedReview: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ce.id, ce.club_id, ce.title, ce.change_type,
            ce.updated_at
     FROM impact_change_events ce
     WHERE ce.status = 'actioned'
       AND ce.updated_at < now() - interval '7 days'
     ORDER BY ce.updated_at`,
  );
  reportFindings(ctx, "change-events.stale-actioned-review", rows);
};

// ---------------------------------------------------------------------------
// assessments
// ---------------------------------------------------------------------------

const overdueActionPlans: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ap.id, ap.club_id, ap.assessment_id, ap.title,
            ap.owner_id, ap.due_on
     FROM impact_action_plans ap
     WHERE ap.status IN ('open', 'in_progress')
       AND ap.due_on IS NOT NULL
       AND ap.due_on < CURRENT_DATE
     ORDER BY ap.due_on`,
  );
  reportFindings(ctx, "assessments.overdue-action-plans", rows);
};

const draftReview: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT a.id, a.club_id, a.change_event_id, a.severity,
            a.created_at
     FROM impact_impact_assessments a
     WHERE a.status = 'draft'
       AND a.created_at < now() - interval '7 days'
     ORDER BY a.created_at`,
  );
  reportFindings(ctx, "assessments.draft-review", rows);
};

// ---------------------------------------------------------------------------
// rules
// ---------------------------------------------------------------------------

const disabledRuleReview: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM impact_rules
     WHERE status = 'disabled'`,
  );
  reportCount(ctx, "rules.disabled-review", count);
};

// ---------------------------------------------------------------------------
// workflows
// ---------------------------------------------------------------------------

const stuckRuns: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT wr.id, wr.club_id, wr.template_id, wr.subject_ref,
            wr.started_at, wr.created_at
     FROM impact_workflow_runs wr
     WHERE wr.status = 'running'
       AND wr.created_at < now() - interval '48 hours'
     ORDER BY wr.created_at`,
  );
  reportFindings(ctx, "workflows.stuck-runs", rows);
};

const draftTemplates: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT wt.id, wt.club_id, wt.name, wt.trigger_event,
            wt.created_at
     FROM impact_workflow_templates wt
     WHERE wt.status = 'draft'
     ORDER BY wt.created_at`,
  );
  reportFindings(ctx, "workflows.draft-templates", rows);
};

// ---------------------------------------------------------------------------
// outbox
// ---------------------------------------------------------------------------

/**
 * Logging dispatcher: delivery to downstream subscribers is an
 * integration concern; the relay's job is to mark rows
 * dispatched once handed off. The event payload is logged at
 * info level for traceability.
 */
function createLoggingDispatcher(logger: JobExecutionContext["logger"]) {
  return {
    async dispatch(event: ImpactDomainEvent): Promise<void> {
      logger.info("outbox.dispatch-pending:dispatched", {
        eventId: event.eventId,
        eventName: event.eventName,
        aggregateType: event.aggregateType,
        aggregateId: event.aggregateId,
      });
    },
  };
}

const dispatchPending: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const repository = new PostgresEventOutboxRepository(db);
  const relay = new EventOutboxRelay(
    repository,
    createLoggingDispatcher(ctx.logger),
    `impact-jobs-${ctx.runId}`,
  );
  const result = await relay.runOnce(50);
  reportCount(
    ctx,
    "outbox.dispatch-pending",
    result.processed,
  );
  const foreign = await drainForeignOutboxes(db);
  reportCount(ctx, "outbox.dispatch-pending:foreign_processed", foreign.processed);
  if (foreign.failed > 0) {
    ctx.logger.warn("outbox.dispatch-pending:foreign_failed", {
      failed: foreign.failed,
    });
  }
  if (result.failed > 0) {
    ctx.logger.warn("outbox.dispatch-pending:failures", {
      failed: result.failed,
    });
  }
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxCleanup: ImpactJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query<{ id: string }>(
    `DELETE FROM impact_event_outbox
     WHERE published_at IS NOT NULL
       AND published_at < now() - interval '30 days'
     RETURNING id`,
  );
  reportCount(ctx, "maintenance.outbox-cleanup", result.rows.length);
};

export const impactJobHandlers: ImpactJobTaskHandlerMap = {
  "change-events.unassessed-review": unassessedReview,
  "change-events.stale-actioned-review": staleActionedReview,
  "assessments.overdue-action-plans": overdueActionPlans,
  "assessments.draft-review": draftReview,
  "rules.disabled-review": disabledRuleReview,
  "workflows.stuck-runs": stuckRuns,
  "workflows.draft-templates": draftTemplates,
  "outbox.dispatch-pending": dispatchPending,
  "maintenance.outbox-cleanup": outboxCleanup,
};
