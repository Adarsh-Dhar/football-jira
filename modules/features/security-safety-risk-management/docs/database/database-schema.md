# Database schema — security safety risk management

7 domain tables, plus `sec_audit_logs` and `sec_event_outbox`.

Domain tables:

- `sec_access_passes`
- `sec_visitors`
- `sec_security_plans`
- `sec_incidents`
- `sec_inspections`
- `sec_procedures`
- `sec_risks`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
