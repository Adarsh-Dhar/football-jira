# Job catalogue — kit equipment management

11 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `repairs.stale-record-review` | `repairs.stale-record-review` | DAY | Open repairs records untouched for more than 30 days. |
| `matchday-kit-plans.stale-record-review` | `matchday-kit-plans.stale-record-review` | DAY | Open matchday-kit-plans records untouched for more than 30 days. |
| `readiness-checklists.stale-record-review` | `readiness-checklists.stale-record-review` | DAY | Open readiness-checklists records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished kit_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending kit_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `laundry-batches.stale-record-review` | `laundry-batches.stale-record-review` | DAY | Open laundry-batches records untouched for more than 30 days. |
| `orders.stale-record-review` | `orders.stale-record-review` | DAY | Open orders records untouched for more than 30 days. |
| `stock-levels.record-count` | `stock-levels.record-count` | WEEK | Weekly row count for stock-levels (capacity review). |
| `items.stale-record-review` | `items.stale-record-review` | DAY | Open items records untouched for more than 30 days. |
| `issues.stale-record-review` | `issues.stale-record-review` | DAY | Open issues records untouched for more than 30 days. |

Jobs are defined with `defineKitJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
