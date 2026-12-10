# Database schema — club command centre

7 domain tables, plus `cmd_audit_logs` and `cmd_event_outbox`.

Domain tables:

- `cmd_briefings`
- `cmd_calendar_events`
- `cmd_notifications`
- `cmd_kpis`
- `cmd_widgets`
- `cmd_reports`
- `cmd_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
