# Migrations — staff management human resources

16 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_hr_staff`
- `002_create_hr_contracts`
- `003_create_hr_leave_requests`
- `004_create_hr_shifts`
- `005_create_hr_training_records`
- `006_create_hr_performance_reviews`
- `007_create_hr_feedback`
- `008_create_hr_grievances`
- `009_create_hr_disciplinary_cases`
- `010_create_hr_onboarding_tasks`
- `011_create_hr_offboarding_tasks`
- `012_create_hr_department_transfers`
- `013_create_hr_documents`
- `014_create_hr_audit_logs`
- `015_create_hr_event_outbox`
- `016_extend_hr_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
