# Migrations — player welfare personal support

15 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_welf_profiles`
- `002_create_welf_check_ins`
- `003_create_welf_support_requests`
- `004_create_welf_counselling_appointments`
- `005_create_welf_workload_concerns`
- `006_create_welf_family_support`
- `007_create_welf_relocation_assistance`
- `008_create_welf_language_support`
- `009_create_welf_financial_education`
- `010_create_welf_career_development`
- `011_create_welf_retirement_transition`
- `012_create_welf_grievances`
- `013_create_welf_audit_logs`
- `014_create_welf_event_outbox`
- `015_extend_welf_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
