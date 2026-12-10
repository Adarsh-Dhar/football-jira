# Job catalogue — ai football operations intelligence

7 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `queries.stale-record-review` | `queries.stale-record-review` | DAY | Open queries records untouched for more than 30 days. |
| `agents.stale-record-review` | `agents.stale-record-review` | DAY | Open agents records untouched for more than 30 days. |
| `briefings.stale-record-review` | `briefings.stale-record-review` | DAY | Open briefings records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished aiops_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending aiops_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `suggestions.stale-record-review` | `suggestions.stale-record-review` | DAY | Open suggestions records untouched for more than 30 days. |

Jobs are defined with `defineAiopsJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
