# Migrations — player performance sports science

14 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_perf_gps_imports`
- `002_create_perf_training_loads`
- `003_create_perf_workload_alerts`
- `004_create_perf_fitness_tests`
- `005_create_perf_fitness_results`
- `006_create_perf_programmes`
- `007_create_perf_objectives`
- `008_create_perf_review_meetings`
- `009_create_perf_recovery_activities`
- `010_create_perf_match_summaries`
- `011_create_perf_audit_logs`
- `012_create_perf_event_outbox`
- `013_extend_perf_event_outbox`
- `014_create_perf_reference_data`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
