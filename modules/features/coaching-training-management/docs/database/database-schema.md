# Database schema — coaching training management

9 domain tables, plus `coach_audit_logs` and `coach_event_outbox`.

Domain tables:

- `coach_sessions`
- `coach_session_plans`
- `coach_drills`
- `coach_attendance`
- `coach_training_groups`
- `coach_coach_assignments`
- `coach_development_objectives`
- `coach_training_programmes`
- `coach_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
