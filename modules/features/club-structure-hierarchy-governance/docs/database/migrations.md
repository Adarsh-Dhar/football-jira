# Migrations — club structure hierarchy governance

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_gov_organisation_units`
- `002_create_gov_roles`
- `003_create_gov_role_assignments`
- `004_create_gov_raci_assignments`
- `005_create_gov_decision_rights`
- `006_create_gov_delegations`
- `007_create_gov_policies`
- `008_create_gov_governance_calendar`
- `009_create_gov_board_reports`
- `010_create_gov_org_changes`
- `011_create_gov_audit_logs`
- `012_create_gov_event_outbox`
- `013_extend_gov_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
