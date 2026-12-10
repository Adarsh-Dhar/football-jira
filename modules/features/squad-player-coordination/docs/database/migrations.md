# Migrations — squad player coordination

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_squad_players`
- `002_create_squad_squads`
- `003_create_squad_memberships`
- `004_create_squad_availability`
- `005_create_squad_selections`
- `006_create_squad_onboarding_tasks`
- `007_create_squad_calendars`
- `008_create_squad_emergency_contacts`
- `009_create_squad_audit_logs`
- `010_create_squad_event_outbox`
- `011_extend_outbox_reference_and_selections`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
