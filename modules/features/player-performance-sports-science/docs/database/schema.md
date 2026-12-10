# Database schema

Migrations live in `database/migrations/` (001-014) and run
through the shared academy migration runner.

| Table | Purpose |
|---|---|
| `perf_gps_imports` | Authorised GPS/session imports (`status`: pending, processed, failed) |
| `perf_training_loads` | Per-player daily load values + unit + source reference |
| `perf_workload_alerts` | Fatigue/workload alerts (`open`, `acknowledged`, `resolved`) |
| `perf_fitness_tests` | Coordinated fitness tests (`planned`, `completed`, `cancelled`) |
| `perf_fitness_results` | Authorised results per test/player |
| `perf_programmes` | S&C programmes (`draft`, `active`, `completed`) |
| `perf_objectives` | Player performance objectives (`active`, `achieved`, `dropped`) |
| `perf_review_meetings` | Performance reviews (`scheduled`, `held`) |
| `perf_recovery_activities` | Recovery sessions (`scheduled`, `done`, `skipped`) |
| `perf_match_summaries` | References to external match summaries |
| `perf_audit_logs` | Business + event-mirror audit trail |
| `perf_event_outbox` | Transactional outbox (`pending`/`published`/`failed`, attempts, next_attempt_at, last_error) |
| `perf_reference_data` | Seeded status/category vocabulary (club_id NULL = global) |

All domain tables carry `club_id`, `created_at`, `updated_at`
and are indexed on `(club_id, status)` where a status exists.
