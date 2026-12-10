# Migrations — team culture social activities team bonding

15 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_culture_events`
- `002_create_culture_dinner_plans`
- `003_create_culture_rsvps`
- `004_create_culture_dietary_requirements`
- `005_create_culture_transport`
- `006_create_culture_expenses`
- `007_create_culture_birthdays`
- `008_create_culture_celebrations`
- `009_create_culture_feedback`
- `010_create_culture_traditions`
- `011_create_culture_recognitions`
- `012_create_culture_social_budgets`
- `013_create_culture_audit_logs`
- `014_create_culture_event_outbox`
- `015_extend_culture_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
