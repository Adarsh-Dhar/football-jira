# Migrations — fixture matchweek manager

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_fixt_competitions`
- `002_create_fixt_fixtures`
- `003_create_fixt_matchweeks`
- `004_create_fixt_matchweek_tasks`
- `005_create_fixt_kickoff_changes`
- `006_create_fixt_matchday_squads`
- `007_create_fixt_match_reports`
- `008_create_fixt_audit_logs`
- `009_create_fixt_event_outbox`
- `010_create_fixt_reference_data`
- `011_extend_outbox_and_matchday_squads`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
