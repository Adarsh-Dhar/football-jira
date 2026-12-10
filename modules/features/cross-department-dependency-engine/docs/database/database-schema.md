# Database schema — cross department dependency engine

4 domain tables, plus `dep_audit_logs` and `dep_event_outbox`.

Domain tables:

- `dep_event_types`
- `dep_dependency_rules`
- `dep_dependencies`
- `dep_occurrences`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
