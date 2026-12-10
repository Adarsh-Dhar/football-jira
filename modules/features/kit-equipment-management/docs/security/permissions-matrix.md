# Permissions matrix — kit equipment management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `kit.items.read` |
| `Manage` | `kit.items.manage` |
| `Read` | `kit.stock-levels.read` |
| `Manage` | `kit.stock-levels.manage` |
| `Read` | `kit.issues.read` |
| `Manage` | `kit.issues.manage` |
| `Read` | `kit.matchday-kit-plans.read` |
| `Manage` | `kit.matchday-kit-plans.manage` |
| `Read` | `kit.readiness-checklists.read` |
| `Manage` | `kit.readiness-checklists.manage` |
| `Read` | `kit.laundry-batches.read` |
| `Manage` | `kit.laundry-batches.manage` |
| `Read` | `kit.repairs.read` |
| `Manage` | `kit.repairs.manage` |
| `Read` | `kit.orders.read` |
| `Manage` | `kit.orders.manage` |
| `Approve` | `kit.orders.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
