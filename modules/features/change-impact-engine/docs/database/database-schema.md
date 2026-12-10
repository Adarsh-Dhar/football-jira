# Database schema — change impact engine

7 domain tables, plus `impact_audit_logs` and `impact_event_outbox`.

Domain tables:

- `impact_change_events`
- `impact_impact_assessments`
- `impact_affected_modules`
- `impact_action_plans`
- `impact_rules`
- `impact_workflow_templates`
- `impact_workflow_runs`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
