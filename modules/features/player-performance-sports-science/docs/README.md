# player-performance-sports-science

Status: scaffold (all endpoints return 501).
Guide source: Section 13 - Player Performance & Sports Science.
Permission prefix: `perf.` (restricted resources use `perf.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| GPS data integration | `/gps-imports` | `perf_gps_imports` |  |
| Training load reporting | `/training-loads` | `perf_training_loads` |  |
| Fatigue and workload alerts | `/workload-alerts` | `perf_workload_alerts` |  |
| Fitness testing coordination | `/fitness-tests` | `perf_fitness_tests` |  |
| Fitness test results | `/fitness-results` | `perf_fitness_results` |  |
| Strength and conditioning programmes | `/programmes` | `perf_programmes` |  |
| Individual performance objectives | `/objectives` | `perf_objectives` |  |
| Performance review meetings | `/review-meetings` | `perf_review_meetings` |  |
| Recovery activities | `/recovery-activities` | `perf_recovery_activities` |  |
| Match performance summaries | `/match-summaries` | `perf_match_summaries` |  |

Also generated: `perf_audit_logs`, `perf_event_outbox`.

## Notes

Sensor analysis and specialist calculations stay in dedicated sports science systems; this module stores references and summaries.

Not built: services, repositories, jobs, events, integrations, tests.
