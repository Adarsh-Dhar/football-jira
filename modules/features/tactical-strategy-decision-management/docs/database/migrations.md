# Migrations — tactical strategy decision management

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_tact_game_plans`
- `002_create_tact_formations`
- `003_create_tact_set_pieces`
- `004_create_tact_opposition_analyses`
- `005_create_tact_player_roles`
- `006_create_tact_lineups`
- `007_create_tact_video_sessions`
- `008_create_tact_decisions`
- `009_create_tact_decision_options`
- `010_create_tact_audit_logs`
- `011_create_tact_event_outbox`
- `012_extend_tact_event_outbox`
- `013_create_tact_reference_data`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
