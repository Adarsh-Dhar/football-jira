# Permissions matrix — player welfare personal support

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `welf.restricted.profiles.read` |
| `Manage` | `welf.restricted.profiles.manage` |
| `Read` | `welf.restricted.check-ins.read` |
| `Manage` | `welf.restricted.check-ins.manage` |
| `Read` | `welf.restricted.support-requests.read` |
| `Manage` | `welf.restricted.support-requests.manage` |
| `Read` | `welf.restricted.counselling-appointments.read` |
| `Manage` | `welf.restricted.counselling-appointments.manage` |
| `Read` | `welf.restricted.workload-concerns.read` |
| `Manage` | `welf.restricted.workload-concerns.manage` |
| `Read` | `welf.restricted.family-support.read` |
| `Manage` | `welf.restricted.family-support.manage` |
| `Read` | `welf.relocation-assistance.read` |
| `Manage` | `welf.relocation-assistance.manage` |
| `Read` | `welf.language-support.read` |
| `Manage` | `welf.language-support.manage` |
| `Read` | `welf.financial-education.read` |
| `Manage` | `welf.financial-education.manage` |
| `Read` | `welf.career-development.read` |
| `Manage` | `welf.career-development.manage` |
| `Read` | `welf.restricted.retirement-transition.read` |
| `Manage` | `welf.restricted.retirement-transition.manage` |
| `Read` | `welf.restricted.grievances.read` |
| `Manage` | `welf.restricted.grievances.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
