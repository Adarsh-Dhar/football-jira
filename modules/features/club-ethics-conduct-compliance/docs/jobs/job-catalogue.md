# Job catalogue — club ethics conduct compliance

15 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `investigations.stale-record-review` | `investigations.stale-record-review` | DAY | Open investigations records untouched for more than 30 days. |
| `audits.stale-record-review` | `audits.stale-record-review` | DAY | Open audits records untouched for more than 30 days. |
| `training-courses.stale-record-review` | `training-courses.stale-record-review` | DAY | Open training-courses records untouched for more than 30 days. |
| `training-completions.record-count` | `training-completions.record-count` | WEEK | Weekly row count for training-completions (capacity review). |
| `declarations.stale-record-review` | `declarations.stale-record-review` | DAY | Open declarations records untouched for more than 30 days. |
| `whistleblowing-reports.stale-record-review` | `whistleblowing-reports.stale-record-review` | DAY | Open whistleblowing-reports records untouched for more than 30 days. |
| `policies.stale-record-review` | `policies.stale-record-review` | DAY | Open policies records untouched for more than 30 days. |
| `integrity-reports.stale-record-review` | `integrity-reports.stale-record-review` | DAY | Open integrity-reports records untouched for more than 30 days. |
| `audit-actions.stale-record-review` | `audit-actions.stale-record-review` | DAY | Open audit-actions records untouched for more than 30 days. |
| `acknowledgements.record-count` | `acknowledgements.record-count` | WEEK | Weekly row count for acknowledgements (capacity review). |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished ethics_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending ethics_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `safeguarding-cases.stale-record-review` | `safeguarding-cases.stale-record-review` | DAY | Open safeguarding-cases records untouched for more than 30 days. |
| `gifts-hospitality.stale-record-review` | `gifts-hospitality.stale-record-review` | DAY | Open gifts-hospitality records untouched for more than 30 days. |

Jobs are defined with `defineEthicsJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
