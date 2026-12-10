# Database schema — media marketing club communications

8 domain tables, plus `mktg_audit_logs` and `mktg_event_outbox`.

Domain tables:

- `mktg_content_items`
- `mktg_calendar_entries`
- `mktg_campaigns`
- `mktg_interviews`
- `mktg_production_requests`
- `mktg_approvals`
- `mktg_crisis_cases`
- `mktg_performance_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
