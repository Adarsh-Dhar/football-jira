# Database schema — club structure hierarchy governance

10 domain tables, plus `gov_audit_logs` and `gov_event_outbox`.

Domain tables:

- `gov_organisation_units`
- `gov_roles`
- `gov_role_assignments`
- `gov_raci_assignments`
- `gov_decision_rights`
- `gov_delegations`
- `gov_policies`
- `gov_governance_calendar`
- `gov_board_reports`
- `gov_org_changes`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
