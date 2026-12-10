# Database schema — matchday operations incident centre

4 domain tables, plus `mday_audit_logs` and `mday_event_outbox`.

Domain tables:

- `mday_matchday_plans`
- `mday_checklist_items`
- `mday_incidents`
- `mday_emergency_procedures`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
