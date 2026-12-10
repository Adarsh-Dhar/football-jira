# Permissions matrix — cross department dependency engine

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `dep.event-types.read` |
| `Manage` | `dep.event-types.manage` |
| `Read` | `dep.dependency-rules.read` |
| `Manage` | `dep.dependency-rules.manage` |
| `Read` | `dep.dependencies.read` |
| `Manage` | `dep.dependencies.manage` |
| `Approve` | `dep.dependencies.approve` |
| `Read` | `dep.occurrences.read` |
| `Manage` | `dep.occurrences.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
