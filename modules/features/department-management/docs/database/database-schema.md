# Database schema — department management

6 domain tables, plus `dept_audit_logs` and `dept_event_outbox`.

Domain tables:

- `dept_departments`
- `dept_members`
- `dept_responsibilities`
- `dept_objectives`
- `dept_cross_department_requests`
- `dept_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
