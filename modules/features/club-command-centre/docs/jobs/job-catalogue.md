# Job catalogue — club command centre

14 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `calendar.upcoming-event-reminder` | `calendar.upcoming-event-reminder` | HOUR | Find scheduled calendar events starting within the next 24 hours. |
| `calendar.stale-event-review` | `calendar.stale-event-review` | DAY | Identify scheduled events whose window has passed and still need completing or cancelling. |
| `kpis.target-review` | `kpis.target-review` | DAY | Find active KPIs that have met or exceeded their target value. |
| `kpis.stale-kpi-review` | `kpis.stale-kpi-review` | WEEK | Identify active KPIs not updated within the last 30 days. |
| `briefings.upcoming-briefing-reminder` | `briefings.upcoming-briefing-reminder` | DAY | Find published briefings dated today or tomorrow so managers can prepare distribution. |
| `briefings.stale-draft-review` | `briefings.stale-draft-review` | DAY | Identify draft briefings older than seven days that may need publishing or archiving. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Relay unpublished cmd_event_outbox events to registered handlers. |
| `maintenance.audit-retention` | `maintenance.audit-retention` | DAY | Identify cmd_audit_logs records eligible for retention review. |
| `maintenance.event-outbox-cleanup` | `maintenance.event-outbox-cleanup` | DAY | Remove published outbox rows older than the retention window. |
| `notifications.unread-digest` | `notifications.unread-digest` | HOUR | Summarise unread notification counts per club for digest reporting. |
| `notifications.dismissed-cleanup` | `notifications.dismissed-cleanup` | DAY | Remove dismissed notifications older than the retention window. |
| `widgets.disabled-widget-review` | `widgets.disabled-widget-review` | WEEK | Review disabled dashboard widgets for re-enablement or removal. |
| `reports.requested-report-processing` | `reports.requested-report-processing` | MINUTE | Generate cmd_reports rows still in 'requested' status (covers missed event delivery). |
| `reports.failed-report-review` | `reports.failed-report-review` | DAY | Identify failed reports for operator review and retry. |

Jobs are defined with `defineCmdJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
