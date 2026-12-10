# Job catalogue — change impact engine

9 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `outbox.dispatch-pending` | `outbox.dispatch-pending` | MINUTE | Dispatch pending impact_event_outbox rows to subscribers. |
| `assessments.overdue-action-plans` | `assessments.overdue-action-plans` | HOUR | Identify open action plans past their due date. |
| `assessments.draft-review` | `assessments.draft-review` | DAY | Identify draft assessments awaiting completion. |
| `workflows.stuck-runs` | `workflows.stuck-runs` | HOUR | Identify workflow runs stuck in the running state. |
| `workflows.draft-templates` | `workflows.draft-templates` | 6 * HOUR | Review draft workflow templates awaiting activation. |
| `change-events.unassessed-review` | `change-events.unassessed-review` | HOUR | Identify detected change events awaiting an impact assessment. |
| `change-events.stale-actioned-review` | `change-events.stale-actioned-review` | 6 * HOUR | Identify actioned change events that have not been closed. |
| `rules.disabled-review` | `rules.disabled-review` | DAY | Review disabled impact rules for possible reactivation. |
| `maintenance.outbox-cleanup` | `maintenance.outbox-cleanup` | DAY | Remove published outbox rows past the retention window. |

Jobs are defined with `defineImpactJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
