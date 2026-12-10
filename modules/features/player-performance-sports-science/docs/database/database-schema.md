# Database schema — player performance sports science

11 domain tables, plus `perf_audit_logs` and `perf_event_outbox`.

Domain tables:

- `perf_gps_imports`
- `perf_training_loads`
- `perf_workload_alerts`
- `perf_fitness_tests`
- `perf_fitness_results`
- `perf_programmes`
- `perf_objectives`
- `perf_review_meetings`
- `perf_recovery_activities`
- `perf_match_summaries`
- `perf_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
