# Job catalogue — ai manager automation

6 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `workflow-runs.stale-record-review` | `workflow-runs.stale-record-review` | DAY | Open workflow-runs records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished autom_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending autom_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `proposed-actions.stale-record-review` | `proposed-actions.stale-record-review` | DAY | Open proposed-actions records untouched for more than 30 days. |
| `automation-rules.stale-record-review` | `automation-rules.stale-record-review` | DAY | Open automation-rules records untouched for more than 30 days. |

Jobs are defined with `defineAutomJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
