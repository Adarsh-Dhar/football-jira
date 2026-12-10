# Permissions matrix — department management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `dept.departments.read` |
| `Manage` | `dept.departments.manage` |
| `Read` | `dept.members.read` |
| `Manage` | `dept.members.manage` |
| `Read` | `dept.responsibilities.read` |
| `Manage` | `dept.responsibilities.manage` |
| `Read` | `dept.objectives.read` |
| `Manage` | `dept.objectives.manage` |
| `Read` | `dept.cross-department-requests.read` |
| `Manage` | `dept.cross-department-requests.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
