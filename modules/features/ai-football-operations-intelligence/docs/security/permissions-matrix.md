# Permissions matrix — ai football operations intelligence

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `aiops.agents.read` |
| `Manage` | `aiops.agents.manage` |
| `Read` | `aiops.restricted.queries.read` |
| `Manage` | `aiops.restricted.queries.manage` |
| `Read` | `aiops.restricted.suggestions.read` |
| `Manage` | `aiops.restricted.suggestions.manage` |
| `Approve` | `aiops.restricted.suggestions.approve` |
| `Read` | `aiops.restricted.briefings.read` |
| `Manage` | `aiops.restricted.briefings.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
