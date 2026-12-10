# Migrations — season planning long term strategy

10 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_season_seasons`
- `002_create_season_objectives`
- `003_create_season_squad_plans`
- `004_create_season_calendar_entries`
- `005_create_season_budget_plans`
- `006_create_season_reviews`
- `007_create_season_initiatives`
- `008_create_season_audit_logs`
- `009_create_season_event_outbox`
- `010_extend_season_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
