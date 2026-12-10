# Job catalogue — travel accommodation relocation

11 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `visa-applications.stale-record-review` | `visa-applications.stale-record-review` | DAY | Open visa-applications records untouched for more than 30 days. |
| `family-travel.stale-record-review` | `family-travel.stale-record-review` | DAY | Open family-travel records untouched for more than 30 days. |
| `housing-support.stale-record-review` | `housing-support.stale-record-review` | DAY | Open housing-support records untouched for more than 30 days. |
| `reservations.stale-record-review` | `reservations.stale-record-review` | DAY | Open reservations records untouched for more than 30 days. |
| `accommodations.stale-record-review` | `accommodations.stale-record-review` | DAY | Open accommodations records untouched for more than 30 days. |
| `relocation-tasks.stale-record-review` | `relocation-tasks.stale-record-review` | DAY | Open relocation-tasks records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished accom_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending accom_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `room-allocations.record-count` | `room-allocations.record-count` | WEEK | Weekly row count for room-allocations (capacity review). |
| `relocation-cases.stale-record-review` | `relocation-cases.stale-record-review` | DAY | Open relocation-cases records untouched for more than 30 days. |

Jobs are defined with `defineAccomJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
