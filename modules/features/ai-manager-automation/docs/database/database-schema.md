# Database schema — ai manager automation

3 domain tables, plus `autom_audit_logs` and `autom_event_outbox`.

Domain tables:

- `autom_automation_rules`
- `autom_workflow_runs`
- `autom_proposed_actions`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
