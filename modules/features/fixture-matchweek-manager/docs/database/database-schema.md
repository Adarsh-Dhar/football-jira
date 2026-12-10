# Database schema — fixture matchweek manager

8 domain tables, plus `fixt_audit_logs` and `fixt_event_outbox`.

Domain tables:

- `fixt_competitions`
- `fixt_fixtures`
- `fixt_matchweeks`
- `fixt_matchweek_tasks`
- `fixt_kickoff_changes`
- `fixt_matchday_squads`
- `fixt_match_reports`
- `fixt_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
