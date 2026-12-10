# Permissions matrix — matchday operations incident centre

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `mday.matchday-plans.read` |
| `Manage` | `mday.matchday-plans.manage` |
| `Approve` | `mday.matchday-plans.approve` |
| `Read` | `mday.checklist-items.read` |
| `Manage` | `mday.checklist-items.manage` |
| `Approve` | `mday.checklist-items.approve` |
| `Read` | `mday.restricted.incidents.read` |
| `Manage` | `mday.restricted.incidents.manage` |
| `Approve` | `mday.restricted.incidents.approve` |
| `Read` | `mday.emergency-procedures.read` |
| `Manage` | `mday.emergency-procedures.manage` |
| `Approve` | `mday.emergency-procedures.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
