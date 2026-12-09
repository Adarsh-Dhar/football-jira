# club-structure-hierarchy-governance

Status: scaffold (all endpoints return 501).
Guide source: Section 8 - Club Structure, Hierarchy & Governance.
Permission prefix: `gov.` (restricted resources use `gov.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Organisation chart; Department hierarchy | `/organisation-units` | `gov_organisation_units` |  |
| Role definitions | `/roles` | `gov_roles` |  |
| Staff directory / role holders | `/role-assignments` | `gov_role_assignments` |  |
| Responsibility matrix (RACI) | `/raci-assignments` | `gov_raci_assignments` |  |
| Decision rights; Approval hierarchy | `/decision-rights` | `gov_decision_rights` |  |
| Authorised delegation | `/delegations` | `gov_delegations` |  + approval |
| Policy management | `/policies` | `gov_policies` |  + approval |
| Governance calendar | `/governance-calendar` | `gov_governance_calendar` |  |
| Board reporting | `/board-reports` | `gov_board_reports` |  |
| Governance history | `/org-changes` | `gov_org_changes` |  |

Also generated: `gov_audit_logs`, `gov_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
