# Database schema — tactical strategy decision management

10 domain tables, plus `tact_audit_logs` and `tact_event_outbox`.

Domain tables:

- `tact_game_plans`
- `tact_formations`
- `tact_set_pieces`
- `tact_opposition_analyses`
- `tact_player_roles`
- `tact_lineups`
- `tact_video_sessions`
- `tact_decisions`
- `tact_decision_options`
- `tact_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
