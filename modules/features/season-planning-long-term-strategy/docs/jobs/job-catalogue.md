# Job catalogue — season planning long term strategy

10 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `squad-plans.stale-record-review` | `squad-plans.stale-record-review` | DAY | Open squad-plans records untouched for more than 30 days. |
| `objectives.stale-record-review` | `objectives.stale-record-review` | DAY | Open objectives records untouched for more than 30 days. |
| `initiatives.stale-record-review` | `initiatives.stale-record-review` | DAY | Open initiatives records untouched for more than 30 days. |
| `calendar-entries.stale-record-review` | `calendar-entries.stale-record-review` | DAY | Open calendar-entries records untouched for more than 30 days. |
| `seasons.stale-record-review` | `seasons.stale-record-review` | DAY | Open seasons records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished season_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending season_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `budget-plans.stale-record-review` | `budget-plans.stale-record-review` | DAY | Open budget-plans records untouched for more than 30 days. |
| `reviews.stale-record-review` | `reviews.stale-record-review` | DAY | Open reviews records untouched for more than 30 days. |

Jobs are defined with `defineSeasonJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
