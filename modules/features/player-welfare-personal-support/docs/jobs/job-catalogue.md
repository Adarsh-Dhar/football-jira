# Job catalogue — player welfare personal support

15 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `grievances.stale-record-review` | `grievances.stale-record-review` | DAY | Open grievances records untouched for more than 30 days. |
| `check-ins.stale-record-review` | `check-ins.stale-record-review` | DAY | Open check-ins records untouched for more than 30 days. |
| `career-development.stale-record-review` | `career-development.stale-record-review` | DAY | Open career-development records untouched for more than 30 days. |
| `retirement-transition.stale-record-review` | `retirement-transition.stale-record-review` | DAY | Open retirement-transition records untouched for more than 30 days. |
| `language-support.stale-record-review` | `language-support.stale-record-review` | DAY | Open language-support records untouched for more than 30 days. |
| `workload-concerns.stale-record-review` | `workload-concerns.stale-record-review` | DAY | Open workload-concerns records untouched for more than 30 days. |
| `support-requests.stale-record-review` | `support-requests.stale-record-review` | DAY | Open support-requests records untouched for more than 30 days. |
| `counselling-appointments.stale-record-review` | `counselling-appointments.stale-record-review` | DAY | Open counselling-appointments records untouched for more than 30 days. |
| `financial-education.record-count` | `financial-education.record-count` | WEEK | Weekly row count for financial-education (capacity review). |
| `family-support.stale-record-review` | `family-support.stale-record-review` | DAY | Open family-support records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished welf_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending welf_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `profiles.stale-record-review` | `profiles.stale-record-review` | DAY | Open profiles records untouched for more than 30 days. |
| `relocation-assistance.stale-record-review` | `relocation-assistance.stale-record-review` | DAY | Open relocation-assistance records untouched for more than 30 days. |

Jobs are defined with `defineWelfJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
