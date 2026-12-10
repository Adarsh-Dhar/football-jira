# Module overview

**club structure hierarchy governance** (`club-structure-hierarchy-governance`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/club-structure-hierarchy-governance`.

## Responsibilities

- OrganisationUnits domain (`organisation-units` routes, backed by `gov_organisation_units`)
- Roles domain (`roles` routes, backed by `gov_roles`)
- RoleAssignments domain (`role-assignments` routes, backed by `gov_role_assignments`)
- RaciAssignments domain (`raci-assignments` routes, backed by `gov_raci_assignments`)
- DecisionRights domain (`decision-rights` routes, backed by `gov_decision_rights`)
- Delegations domain (`delegations` routes, backed by `gov_delegations`)
- Policies domain (`policies` routes, backed by `gov_policies`)
- GovernanceCalendar domain (`governance-calendar` routes, backed by `gov_governance_calendar`)
- BoardReports domain (`board-reports` routes, backed by `gov_board_reports`)
- OrgChanges domain (`org-changes` routes, backed by `gov_org_changes`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `organisation-units` | `organisation-units` | 4 endpoints |
| `roles` | `roles` | 4 endpoints |
| `role-assignments` | `role-assignments` | 4 endpoints |
| `raci-assignments` | `raci-assignments` | 4 endpoints |
| `decision-rights` | `decision-rights` | 4 endpoints |
| `delegations` | `delegations` | 6 endpoints |
| `policies` | `policies` | 6 endpoints |
| `governance-calendar` | `governance-calendar` | 4 endpoints |
| `board-reports` | `board-reports` | 4 endpoints |
| `org-changes` | `org-changes` | 4 endpoints |

## Data

10 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `gov_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createGovJobSystem`.
