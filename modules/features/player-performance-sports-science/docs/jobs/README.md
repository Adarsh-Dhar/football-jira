# Jobs

`createPerfSportsScienceJobSystem(handlers, options)` builds
the scheduler/runner/dispatcher over `perfSportsScienceJobRegistry`
(20 jobs, count enforced at import time).

| Task | Schedule intent |
|---|---|
| `gps-imports.pending-review` / `.failed-review` | Stale pending, recent failures |
| `training-loads.recent-ingestion` / `.weekly-coverage` | Ingestion volume, player coverage |
| `workload-alerts.open-review` / `.stale-open` | Open alerts, >48h SLA breaches |
| `fitness-tests.upcoming-tests` / `.uncompleted` | Upcoming and overdue planned tests |
| `fitness-results.missing-for-completed-tests` | Completed tests without results |
| `programmes.active-review` | Weekly active-programme review |
| `objectives.review-due` / `.overdue-review` | Objective review dates |
| `review-meetings.upcoming` / `.unheld` | Scheduled vs held meetings |
| `recovery-activities.upcoming` / `.stale-scheduled` | Recovery slots |
| `match-summaries.pending-ref` | Summaries missing `summary_ref` |
| `maintenance.outbox-backlog` / `.outbox-dispatch` / `.audit-log-review` | Outbox health + audit volume |

Handlers live in `perf-sports-science-job-handlers.ts`; they
perform real `perf_*` queries and log findings (the
notification pipeline belongs to consuming modules).
