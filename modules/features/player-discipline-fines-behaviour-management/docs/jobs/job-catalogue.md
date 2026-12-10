# Job catalogue — player discipline fines behaviour management

12 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `fine-fund-entries.record-count` | `fine-fund-entries.record-count` | WEEK | Weekly row count for fine-fund-entries (capacity review). |
| `policies.stale-record-review` | `policies.stale-record-review` | DAY | Open policies records untouched for more than 30 days. |
| `appeals.stale-record-review` | `appeals.stale-record-review` | DAY | Open appeals records untouched for more than 30 days. |
| `sanctions.stale-record-review` | `sanctions.stale-record-review` | DAY | Open sanctions records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished disc_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending disc_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `sanction-notifications.record-count` | `sanction-notifications.record-count` | WEEK | Weekly row count for sanction-notifications (capacity review). |
| `categories.stale-record-review` | `categories.stale-record-review` | DAY | Open categories records untouched for more than 30 days. |
| `exemptions.stale-record-review` | `exemptions.stale-record-review` | DAY | Open exemptions records untouched for more than 30 days. |
| `incidents.stale-record-review` | `incidents.stale-record-review` | DAY | Open incidents records untouched for more than 30 days. |
| `reports.stale-record-review` | `reports.stale-record-review` | DAY | Open reports records untouched for more than 30 days. |

Jobs are defined with `defineDiscJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
