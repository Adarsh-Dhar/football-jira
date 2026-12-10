# Database schema — season planning long term strategy

7 domain tables, plus `season_audit_logs` and `season_event_outbox`.

Domain tables:

- `season_seasons`
- `season_objectives`
- `season_squad_plans`
- `season_calendar_entries`
- `season_budget_plans`
- `season_reviews`
- `season_initiatives`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
