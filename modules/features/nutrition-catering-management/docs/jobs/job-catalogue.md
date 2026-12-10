# Job catalogue — nutrition catering management

11 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `meal-plans.stale-record-review` | `meal-plans.stale-record-review` | DAY | Open meal-plans records untouched for more than 30 days. |
| `catering-orders.stale-record-review` | `catering-orders.stale-record-review` | DAY | Open catering-orders records untouched for more than 30 days. |
| `stock-items.record-count` | `stock-items.record-count` | WEEK | Weekly row count for stock-items (capacity review). |
| `dietary-requirements.record-count` | `dietary-requirements.record-count` | WEEK | Weekly row count for dietary-requirements (capacity review). |
| `feedback.record-count` | `feedback.record-count` | WEEK | Weekly row count for feedback (capacity review). |
| `matchday-catering.stale-record-review` | `matchday-catering.stale-record-review` | DAY | Open matchday-catering records untouched for more than 30 days. |
| `menus.stale-record-review` | `menus.stale-record-review` | DAY | Open menus records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished nutr_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending nutr_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `supplement-approvals.stale-record-review` | `supplement-approvals.stale-record-review` | DAY | Open supplement-approvals records untouched for more than 30 days. |

Jobs are defined with `defineNutrJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
