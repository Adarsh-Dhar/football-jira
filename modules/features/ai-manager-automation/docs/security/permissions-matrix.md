# Permissions matrix — ai manager automation

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `autom.automation-rules.read` |
| `Manage` | `autom.automation-rules.manage` |
| `Approve` | `autom.automation-rules.approve` |
| `Read` | `autom.workflow-runs.read` |
| `Manage` | `autom.workflow-runs.manage` |
| `Read` | `autom.restricted.proposed-actions.read` |
| `Manage` | `autom.restricted.proposed-actions.manage` |
| `Approve` | `autom.restricted.proposed-actions.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
