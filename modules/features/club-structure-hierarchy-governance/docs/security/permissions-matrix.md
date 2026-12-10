# Permissions matrix — club structure hierarchy governance

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `gov.organisation-units.read` |
| `Manage` | `gov.organisation-units.manage` |
| `Read` | `gov.roles.read` |
| `Manage` | `gov.roles.manage` |
| `Read` | `gov.role-assignments.read` |
| `Manage` | `gov.role-assignments.manage` |
| `Read` | `gov.raci-assignments.read` |
| `Manage` | `gov.raci-assignments.manage` |
| `Read` | `gov.decision-rights.read` |
| `Manage` | `gov.decision-rights.manage` |
| `Read` | `gov.delegations.read` |
| `Manage` | `gov.delegations.manage` |
| `Approve` | `gov.delegations.approve` |
| `Read` | `gov.policies.read` |
| `Manage` | `gov.policies.manage` |
| `Approve` | `gov.policies.approve` |
| `Read` | `gov.governance-calendar.read` |
| `Manage` | `gov.governance-calendar.manage` |
| `Read` | `gov.board-reports.read` |
| `Manage` | `gov.board-reports.manage` |
| `Read` | `gov.org-changes.read` |
| `Manage` | `gov.org-changes.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
