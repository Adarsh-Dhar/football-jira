# Job catalogue — player performance sports science

20 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `match-summaries.pending-ref` | `match-summaries.pending-ref` | DAY | Flag match performance summaries missing a summary reference. |
| `gps-imports.pending-review` | `gps-imports.pending-review` | HOUR | Flag GPS imports stuck in pending for over an hour. |
| `gps-imports.failed-review` | `gps-imports.failed-review` | DAY | Review GPS imports that failed in the last 7 days. |
| `review-meetings.upcoming` | `review-meetings.upcoming` | DAY | Identify review meetings scheduled in the next 7 days. |
| `review-meetings.unheld` | `review-meetings.unheld` | DAY | Flag scheduled review meetings whose date has passed. |
| `objectives.review-due` | `objectives.review-due` | DAY | Identify active objectives due for review in the next 7 days. |
| `objectives.overdue-review` | `objectives.overdue-review` | DAY | Flag active objectives whose review date has passed. |
| `programmes.active-review` | `programmes.active-review` | WEEK | Weekly review of active strength & conditioning programmes. |
| `fitness-tests.upcoming-tests` | `fitness-tests.upcoming-tests` | DAY | Identify fitness tests scheduled in the next 7 days. |
| `fitness-tests.uncompleted` | `fitness-tests.uncompleted` | DAY | Flag planned fitness tests whose scheduled date has passed. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished perf_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending perf_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `fitness-results.missing-for-completed-tests` | `fitness-results.missing-for-completed-tests` | DAY | Flag completed fitness tests with no recorded results. |
| `recovery-activities.upcoming` | `recovery-activities.upcoming` | HOUR | Identify recovery activities scheduled in the next 48 hours. |
| `recovery-activities.stale-scheduled` | `recovery-activities.stale-scheduled` | DAY | Flag recovery activities still scheduled 24h after their slot. |
| `training-loads.recent-ingestion` | `training-loads.recent-ingestion` | HOUR | Report training load records ingested in the last 24 hours. |
| `training-loads.weekly-coverage` | `training-loads.weekly-coverage` | DAY | Count players with training load data in the last 7 days. |
| `workload-alerts.open-review` | `workload-alerts.open-review` | HOUR | Report open and acknowledged workload alerts. |
| `workload-alerts.stale-open` | `workload-alerts.stale-open` | DAY | Flag workload alerts still open after 48 hours. |

Jobs are defined with `definePerfJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
