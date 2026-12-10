# Event catalogue — player performance sports science

Domain events emitted by this module (33 types).

| Event key | Name |
|---|---|
| `gpsImports.created` | `perf.gps_import.created` |
| `gpsImports.updated` | `perf.gps_import.updated` |
| `gpsImports.processed` | `perf.gps_import.processed` |
| `gpsImports.failed` | `perf.gps_import.failed` |
| `trainingLoads.created` | `perf.training_load.created` |
| `trainingLoads.updated` | `perf.training_load.updated` |
| `workloadAlerts.created` | `perf.workload_alert.created` |
| `workloadAlerts.updated` | `perf.workload_alert.updated` |
| `workloadAlerts.acknowledged` | `perf.workload_alert.acknowledged` |
| `workloadAlerts.resolved` | `perf.workload_alert.resolved` |
| `fitnessTests.created` | `perf.fitness_test.created` |
| `fitnessTests.updated` | `perf.fitness_test.updated` |
| `fitnessTests.completed` | `perf.fitness_test.completed` |
| `fitnessTests.cancelled` | `perf.fitness_test.cancelled` |
| `fitnessResults.created` | `perf.fitness_result.created` |
| `fitnessResults.updated` | `perf.fitness_result.updated` |
| `programmes.created` | `perf.programme.created` |
| `programmes.updated` | `perf.programme.updated` |
| `programmes.activated` | `perf.programme.activated` |
| `programmes.completed` | `perf.programme.completed` |
| `objectives.created` | `perf.objective.created` |
| `objectives.updated` | `perf.objective.updated` |
| `objectives.achieved` | `perf.objective.achieved` |
| `objectives.dropped` | `perf.objective.dropped` |
| `reviewMeetings.created` | `perf.review_meeting.created` |
| `reviewMeetings.updated` | `perf.review_meeting.updated` |
| `reviewMeetings.held` | `perf.review_meeting.held` |
| `recoveryActivities.created` | `perf.recovery_activity.created` |
| `recoveryActivities.updated` | `perf.recovery_activity.updated` |
| `recoveryActivities.done` | `perf.recovery_activity.done` |
| `recoveryActivities.skipped` | `perf.recovery_activity.skipped` |
| `matchSummaries.created` | `perf.match_summary.created` |
| `matchSummaries.updated` | `perf.match_summary.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
