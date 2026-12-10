import type {
  CommandCentreJobTaskHandler,
  CommandCentreJobTaskHandlerMap,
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
 * Club Command Centre job handlers.
 *
 * Every registered task performs a real check against the
 * module schema. "Reminder"/"review"/"digest" jobs log the
 * records they find; state-maintenance jobs (report
 * processing, outbox dispatch, cleanup) mutate data directly.
 */

// ---------------------------------------------------------------------------
// briefings
// ---------------------------------------------------------------------------

const upcomingBriefingReminder: CommandCentreJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, title, briefing_date, audience_role
       FROM cmd_briefings
       WHERE status = 'published'
         AND briefing_date BETWEEN CURRENT_DATE
           AND CURRENT_DATE + interval '1 day'
       ORDER BY briefing_date, club_id`,
    );
    reportFindings(ctx, "briefings.upcoming-briefing-reminder", rows);
  };

const staleDraftReview: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, briefing_date, created_at
     FROM cmd_briefings
     WHERE status = 'draft'
       AND created_at < now() - interval '7 days'
     ORDER BY created_at
     LIMIT 100`,
  );
  reportFindings(ctx, "briefings.stale-draft-review", rows);
};

// ---------------------------------------------------------------------------
// calendar
// ---------------------------------------------------------------------------

const upcomingEventReminder: CommandCentreJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, title, starts_at, ends_at, module_ref
       FROM cmd_calendar_events
       WHERE status = 'scheduled'
         AND starts_at BETWEEN now()
           AND now() + interval '24 hours'
       ORDER BY starts_at`,
    );
    reportFindings(ctx, "calendar.upcoming-event-reminder", rows);
  };

const staleEventReview: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, starts_at, ends_at
     FROM cmd_calendar_events
     WHERE status = 'scheduled'
       AND COALESCE(ends_at, starts_at) < now() - interval '1 hour'
     ORDER BY starts_at
     LIMIT 100`,
  );
  reportFindings(ctx, "calendar.stale-event-review", rows);
};

// ---------------------------------------------------------------------------
// notifications
// ---------------------------------------------------------------------------

const unreadDigest: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT club_id,
            COUNT(*)::int AS unread_count,
            COUNT(*) FILTER (WHERE severity = 'critical')::int
              AS critical_count
     FROM cmd_notifications
     WHERE status = 'unread'
     GROUP BY club_id
     ORDER BY unread_count DESC`,
  );
  reportFindings(ctx, "notifications.unread-digest", rows);
};

const dismissedCleanup: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM cmd_notifications
     WHERE id IN (
       SELECT id FROM cmd_notifications
       WHERE status = 'dismissed'
         AND updated_at < now() - interval '90 days'
       ORDER BY updated_at
       LIMIT 500
     )`,
  );
  reportCount(
    ctx,
    "notifications.dismissed-cleanup:removed",
    result.rowCount ?? 0,
  );
};

// ---------------------------------------------------------------------------
// kpis
// ---------------------------------------------------------------------------

const targetReview: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, name, metric_key, current_value,
            target_value, period
     FROM cmd_kpis
     WHERE status = 'active'
       AND target_value IS NOT NULL
       AND current_value IS NOT NULL
       AND current_value >= target_value
     ORDER BY club_id, name`,
  );
  reportFindings(ctx, "kpis.target-review", rows);
};

const staleKpiReview: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, name, metric_key, updated_at
     FROM cmd_kpis
     WHERE status = 'active'
       AND updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 100`,
  );
  reportFindings(ctx, "kpis.stale-kpi-review", rows);
};

// ---------------------------------------------------------------------------
// widgets
// ---------------------------------------------------------------------------

const disabledWidgetReview: CommandCentreJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, title, widget_type, owner_id, updated_at
       FROM cmd_widgets
       WHERE status = 'disabled'
       ORDER BY updated_at
       LIMIT 100`,
    );
    reportFindings(
      ctx,
      "widgets.disabled-widget-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// reports
// ---------------------------------------------------------------------------

const requestedReportProcessing: CommandCentreJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const { ReportService } = await import(
      "../services/report.service.ts"
    );
    const service = new ReportService(db);
    const result = await service.processRequestedBatch(25);
    reportCount(
      ctx,
      "reports.requested-report-processing:generated",
      result.processed,
    );
    if (result.failed > 0) {
      reportCount(
        ctx,
        "reports.requested-report-processing:failed",
        result.failed,
      );
    }
  };

const failedReportReview: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, report_type, error, updated_at
     FROM cmd_reports
     WHERE status = 'failed'
     ORDER BY updated_at DESC
     LIMIT 100`,
  );
  reportFindings(ctx, "reports.failed-report-review", rows);
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxDispatch: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const { createClubCommandCentreEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { relay, drainForeign } =
    createClubCommandCentreEventRuntime(db);
  const result = await relay.runOnce(50);
  const foreign = await drainForeign();
  if (foreign.processed > 0 || foreign.failed > 0) {
    reportCount(
      ctx,
      "maintenance.outbox-dispatch:foreign_processed",
      foreign.processed,
    );
    if (foreign.failed > 0) {
      reportCount(
        ctx,
        "maintenance.outbox-dispatch:foreign_failed",
        foreign.failed,
      );
    }
  }
  reportCount(
    ctx,
    "maintenance.outbox-dispatch:processed",
    result.processed,
  );
  if (result.failed > 0) {
    reportCount(
      ctx,
      "maintenance.outbox-dispatch:failed",
      result.failed,
    );
  }
};

const auditRetention: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT COUNT(*)::int AS count
     FROM cmd_audit_logs
     WHERE created_at < now() - interval '365 days'`,
  );
  const count = Number(rows[0]?.count ?? 0);
  reportCount(ctx, "maintenance.audit-retention:eligible", count);
};

const eventOutboxCleanup: CommandCentreJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM cmd_event_outbox
     WHERE id IN (
       SELECT id FROM cmd_event_outbox
       WHERE status = 'published'
         AND published_at < now() - interval '30 days'
       ORDER BY published_at
       LIMIT 500
     )`,
  );
  reportCount(
    ctx,
    "maintenance.event-outbox-cleanup:removed",
    result.rowCount ?? 0,
  );
};

export const commandCentreJobHandlers: CommandCentreJobTaskHandlerMap = {
  "briefings.upcoming-briefing-reminder": upcomingBriefingReminder,
  "briefings.stale-draft-review": staleDraftReview,

  "calendar.upcoming-event-reminder": upcomingEventReminder,
  "calendar.stale-event-review": staleEventReview,

  "notifications.unread-digest": unreadDigest,
  "notifications.dismissed-cleanup": dismissedCleanup,

  "kpis.target-review": targetReview,
  "kpis.stale-kpi-review": staleKpiReview,

  "widgets.disabled-widget-review": disabledWidgetReview,

  "reports.requested-report-processing": requestedReportProcessing,
  "reports.failed-report-review": failedReportReview,

  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-retention": auditRetention,
  "maintenance.event-outbox-cleanup": eventOutboxCleanup,
};
