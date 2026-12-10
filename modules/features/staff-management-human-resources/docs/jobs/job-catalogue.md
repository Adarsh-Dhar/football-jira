# Job catalogue — staff management human resources

16 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `grievances.stale-record-review` | `grievances.stale-record-review` | DAY | Open grievances records untouched for more than 30 days. |
| `offboarding-tasks.stale-record-review` | `offboarding-tasks.stale-record-review` | DAY | Open offboarding-tasks records untouched for more than 30 days. |
| `disciplinary-cases.stale-record-review` | `disciplinary-cases.stale-record-review` | DAY | Open disciplinary-cases records untouched for more than 30 days. |
| `contracts.stale-record-review` | `contracts.stale-record-review` | DAY | Open contracts records untouched for more than 30 days. |
| `performance-reviews.stale-record-review` | `performance-reviews.stale-record-review` | DAY | Open performance-reviews records untouched for more than 30 days. |
| `leave-requests.stale-record-review` | `leave-requests.stale-record-review` | DAY | Open leave-requests records untouched for more than 30 days. |
| `feedback.record-count` | `feedback.record-count` | WEEK | Weekly row count for feedback (capacity review). |
| `training-records.record-count` | `training-records.record-count` | WEEK | Weekly row count for training-records (capacity review). |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished hr_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending hr_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `staff.stale-record-review` | `staff.stale-record-review` | DAY | Open staff records untouched for more than 30 days. |
| `documents.record-count` | `documents.record-count` | WEEK | Weekly row count for documents (capacity review). |
| `onboarding-tasks.stale-record-review` | `onboarding-tasks.stale-record-review` | DAY | Open onboarding-tasks records untouched for more than 30 days. |
| `department-transfers.stale-record-review` | `department-transfers.stale-record-review` | DAY | Open department-transfers records untouched for more than 30 days. |
| `shifts.record-count` | `shifts.record-count` | WEEK | Weekly row count for shifts (capacity review). |

Jobs are defined with `defineHrJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
