# Permissions matrix — player discipline fines behaviour management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `disc.restricted.policies.read` |
| `Manage` | `disc.restricted.policies.manage` |
| `Approve` | `disc.restricted.policies.approve` |
| `Read` | `disc.restricted.categories.read` |
| `Manage` | `disc.restricted.categories.manage` |
| `Read` | `disc.restricted.incidents.read` |
| `Manage` | `disc.restricted.incidents.manage` |
| `Read` | `disc.restricted.sanctions.read` |
| `Manage` | `disc.restricted.sanctions.manage` |
| `Approve` | `disc.restricted.sanctions.approve` |
| `Read` | `disc.restricted.sanction-notifications.read` |
| `Manage` | `disc.restricted.sanction-notifications.manage` |
| `Read` | `disc.restricted.appeals.read` |
| `Manage` | `disc.restricted.appeals.manage` |
| `Approve` | `disc.restricted.appeals.approve` |
| `Read` | `disc.restricted.exemptions.read` |
| `Manage` | `disc.restricted.exemptions.manage` |
| `Approve` | `disc.restricted.exemptions.approve` |
| `Read` | `disc.restricted.fine-fund-entries.read` |
| `Manage` | `disc.restricted.fine-fund-entries.manage` |
| `Read` | `disc.restricted.reports.read` |
| `Manage` | `disc.restricted.reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
