# Module overview

**player performance sports science** (`player-performance-sports-science`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/player-performance-sports-science`.

## Responsibilities

- GpsImports domain (`gps-imports` routes, backed by `perf_gps_imports`)
- TrainingLoads domain (`training-loads` routes, backed by `perf_training_loads`)
- WorkloadAlerts domain (`workload-alerts` routes, backed by `perf_workload_alerts`)
- FitnessTests domain (`fitness-tests` routes, backed by `perf_fitness_tests`)
- FitnessResults domain (`fitness-results` routes, backed by `perf_fitness_results`)
- Programmes domain (`programmes` routes, backed by `perf_programmes`)
- Objectives domain (`objectives` routes, backed by `perf_objectives`)
- ReviewMeetings domain (`review-meetings` routes, backed by `perf_review_meetings`)
- RecoveryActivities domain (`recovery-activities` routes, backed by `perf_recovery_activities`)
- MatchSummaries domain (`match-summaries` routes, backed by `perf_match_summaries`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `gps-imports` | `gps-imports` | 4 endpoints |
| `training-loads` | `training-loads` | 4 endpoints |
| `workload-alerts` | `workload-alerts` | 4 endpoints |
| `fitness-tests` | `fitness-tests` | 4 endpoints |
| `fitness-results` | `fitness-results` | 4 endpoints |
| `programmes` | `programmes` | 4 endpoints |
| `objectives` | `objectives` | 4 endpoints |
| `review-meetings` | `review-meetings` | 4 endpoints |
| `recovery-activities` | `recovery-activities` | 4 endpoints |
| `match-summaries` | `match-summaries` | 4 endpoints |

## Data

11 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `perf_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createPerfJobSystem`.
