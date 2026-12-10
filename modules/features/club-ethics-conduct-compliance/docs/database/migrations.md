# Migrations — club ethics conduct compliance

15 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_ethics_policies`
- `002_create_ethics_acknowledgements`
- `003_create_ethics_declarations`
- `004_create_ethics_gifts_hospitality`
- `005_create_ethics_whistleblowing_reports`
- `006_create_ethics_investigations`
- `007_create_ethics_safeguarding_cases`
- `008_create_ethics_integrity_reports`
- `009_create_ethics_training_courses`
- `010_create_ethics_training_completions`
- `011_create_ethics_audits`
- `012_create_ethics_audit_actions`
- `013_create_ethics_audit_logs`
- `014_create_ethics_event_outbox`
- `015_extend_ethics_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
