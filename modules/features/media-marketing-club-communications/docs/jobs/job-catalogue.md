# Job catalogue — media marketing club communications

11 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `content-items.stale-record-review` | `content-items.stale-record-review` | DAY | Open content-items records untouched for more than 30 days. |
| `performance-reports.stale-record-review` | `performance-reports.stale-record-review` | DAY | Open performance-reports records untouched for more than 30 days. |
| `calendar-entries.stale-record-review` | `calendar-entries.stale-record-review` | DAY | Open calendar-entries records untouched for more than 30 days. |
| `crisis-cases.stale-record-review` | `crisis-cases.stale-record-review` | DAY | Open crisis-cases records untouched for more than 30 days. |
| `production-requests.stale-record-review` | `production-requests.stale-record-review` | DAY | Open production-requests records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished mktg_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending mktg_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `campaigns.stale-record-review` | `campaigns.stale-record-review` | DAY | Open campaigns records untouched for more than 30 days. |
| `approvals.stale-record-review` | `approvals.stale-record-review` | DAY | Open approvals records untouched for more than 30 days. |
| `interviews.stale-record-review` | `interviews.stale-record-review` | DAY | Open interviews records untouched for more than 30 days. |

Jobs are defined with `defineMktgJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
