# Migrations — coaching training management

12 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_coach_sessions`
- `002_create_coach_session_plans`
- `003_create_coach_drills`
- `004_create_coach_attendance`
- `005_create_coach_training_groups`
- `006_create_coach_coach_assignments`
- `007_create_coach_development_objectives`
- `008_create_coach_training_programmes`
- `009_create_coach_audit_logs`
- `010_create_coach_event_outbox`
- `011_create_coach_reference_data`
- `012_extend_coach_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
