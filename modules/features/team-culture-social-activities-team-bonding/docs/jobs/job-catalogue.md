# Job catalogue — team culture social activities team bonding

15 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `transport.record-count` | `transport.record-count` | WEEK | Weekly row count for transport (capacity review). |
| `dietary-requirements.record-count` | `dietary-requirements.record-count` | WEEK | Weekly row count for dietary-requirements (capacity review). |
| `expenses.record-count` | `expenses.record-count` | WEEK | Weekly row count for expenses (capacity review). |
| `birthdays.record-count` | `birthdays.record-count` | WEEK | Weekly row count for birthdays (capacity review). |
| `celebrations.stale-record-review` | `celebrations.stale-record-review` | DAY | Open celebrations records untouched for more than 30 days. |
| `feedback.record-count` | `feedback.record-count` | WEEK | Weekly row count for feedback (capacity review). |
| `social-budgets.record-count` | `social-budgets.record-count` | WEEK | Weekly row count for social-budgets (capacity review). |
| `rsvps.stale-record-review` | `rsvps.stale-record-review` | DAY | Open rsvps records untouched for more than 30 days. |
| `dinner-plans.stale-record-review` | `dinner-plans.stale-record-review` | DAY | Open dinner-plans records untouched for more than 30 days. |
| `recognitions.record-count` | `recognitions.record-count` | WEEK | Weekly row count for recognitions (capacity review). |
| `traditions.record-count` | `traditions.record-count` | WEEK | Weekly row count for traditions (capacity review). |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished culture_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending culture_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `events.stale-record-review` | `events.stale-record-review` | DAY | Open events records untouched for more than 30 days. |

Jobs are defined with `defineCultureJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
