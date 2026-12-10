# Migrations — suspension player eligibility management

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_elig_card_events`
- `002_create_elig_threshold_rules`
- `003_create_elig_suspensions`
- `004_create_elig_suspension_matches`
- `005_create_elig_appeals`
- `006_create_elig_eligibility_checks`
- `007_create_elig_internal_restrictions`
- `008_create_elig_squad_alerts`
- `009_create_elig_reports`
- `010_create_elig_audit_logs`
- `011_create_elig_event_outbox`
- `012_extend_elig_event_outbox`
- `013_extend_rules_and_restrictions`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
