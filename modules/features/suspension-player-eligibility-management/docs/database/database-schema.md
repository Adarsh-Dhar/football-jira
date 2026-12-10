# Database schema — suspension player eligibility management

9 domain tables, plus `elig_audit_logs` and `elig_event_outbox`.

Domain tables:

- `elig_card_events`
- `elig_threshold_rules`
- `elig_suspensions`
- `elig_suspension_matches`
- `elig_appeals`
- `elig_eligibility_checks`
- `elig_internal_restrictions`
- `elig_squad_alerts`
- `elig_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
