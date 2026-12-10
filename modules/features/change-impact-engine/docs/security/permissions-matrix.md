# Permissions matrix — change impact engine

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `impact.change-events.read` |
| `Manage` | `impact.change-events.manage` |
| `Read` | `impact.impact-assessments.read` |
| `Manage` | `impact.impact-assessments.manage` |
| `Read` | `impact.affected-modules.read` |
| `Manage` | `impact.affected-modules.manage` |
| `Read` | `impact.action-plans.read` |
| `Manage` | `impact.action-plans.manage` |
| `Read` | `impact.rules.read` |
| `Manage` | `impact.rules.manage` |
| `Approve` | `impact.rules.approve` |
| `Read` | `impact.workflow-templates.read` |
| `Manage` | `impact.workflow-templates.manage` |
| `Read` | `impact.workflow-runs.read` |
| `Manage` | `impact.workflow-runs.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
