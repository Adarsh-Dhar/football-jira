# Job catalogue — matchday operations incident centre

7 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `matchday-plans.stale-record-review` | `matchday-plans.stale-record-review` | DAY | Open matchday-plans records untouched for more than 30 days. |
| `emergency-procedures.stale-record-review` | `emergency-procedures.stale-record-review` | DAY | Open emergency-procedures records untouched for more than 30 days. |
| `checklist-items.stale-record-review` | `checklist-items.stale-record-review` | DAY | Open checklist-items records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished mday_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending mday_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `incidents.stale-record-review` | `incidents.stale-record-review` | DAY | Open incidents records untouched for more than 30 days. |

Jobs are defined with `defineMdayJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
