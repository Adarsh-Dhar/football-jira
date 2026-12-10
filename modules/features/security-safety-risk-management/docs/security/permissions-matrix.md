# Permissions matrix — security safety risk management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `sec.restricted.access-passes.read` |
| `Manage` | `sec.restricted.access-passes.manage` |
| `Approve` | `sec.restricted.access-passes.approve` |
| `Read` | `sec.restricted.visitors.read` |
| `Manage` | `sec.restricted.visitors.manage` |
| `Read` | `sec.restricted.security-plans.read` |
| `Manage` | `sec.restricted.security-plans.manage` |
| `Approve` | `sec.restricted.security-plans.approve` |
| `Read` | `sec.restricted.incidents.read` |
| `Manage` | `sec.restricted.incidents.manage` |
| `Approve` | `sec.restricted.incidents.approve` |
| `Read` | `sec.inspections.read` |
| `Manage` | `sec.inspections.manage` |
| `Read` | `sec.restricted.procedures.read` |
| `Manage` | `sec.restricted.procedures.manage` |
| `Approve` | `sec.restricted.procedures.approve` |
| `Read` | `sec.restricted.risks.read` |
| `Manage` | `sec.restricted.risks.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
