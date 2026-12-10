# Job catalogue — club structure hierarchy governance

13 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `decision-rights.record-count` | `decision-rights.record-count` | WEEK | Weekly row count for decision-rights (capacity review). |
| `role-assignments.stale-record-review` | `role-assignments.stale-record-review` | DAY | Open role-assignments records untouched for more than 30 days. |
| `organisation-units.stale-record-review` | `organisation-units.stale-record-review` | DAY | Open organisation-units records untouched for more than 30 days. |
| `org-changes.record-count` | `org-changes.record-count` | WEEK | Weekly row count for org-changes (capacity review). |
| `roles.stale-record-review` | `roles.stale-record-review` | DAY | Open roles records untouched for more than 30 days. |
| `policies.stale-record-review` | `policies.stale-record-review` | DAY | Open policies records untouched for more than 30 days. |
| `delegations.stale-record-review` | `delegations.stale-record-review` | DAY | Open delegations records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished gov_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending gov_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `raci-assignments.record-count` | `raci-assignments.record-count` | WEEK | Weekly row count for raci-assignments (capacity review). |
| `governance-calendar.stale-record-review` | `governance-calendar.stale-record-review` | DAY | Open governance-calendar records untouched for more than 30 days. |
| `board-reports.stale-record-review` | `board-reports.stale-record-review` | DAY | Open board-reports records untouched for more than 30 days. |

Jobs are defined with `defineGovJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
