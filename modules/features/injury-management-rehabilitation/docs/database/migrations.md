# Migrations — injury management rehabilitation

16 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_injury_injuries`
- `002_create_injury_assessments`
- `003_create_injury_treatment_plans`
- `004_create_injury_rehab_plans`
- `005_create_injury_rehab_sessions`
- `006_create_injury_milestones`
- `007_create_injury_training_restrictions`
- `008_create_injury_availability`
- `009_create_injury_return_to_training`
- `010_create_injury_clearances`
- `011_create_injury_staff_assignments`
- `012_create_injury_reports`
- `013_create_injury_audit_logs`
- `014_create_injury_event_outbox`
- `015_create_injury_reference_data`
- `016_extend_injury_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
