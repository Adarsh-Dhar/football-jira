# Permissions matrix — coaching training management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `coach.sessions.read` |
| `Manage` | `coach.sessions.manage` |
| `Read` | `coach.session-plans.read` |
| `Manage` | `coach.session-plans.manage` |
| `Approve` | `coach.session-plans.approve` |
| `Read` | `coach.drills.read` |
| `Manage` | `coach.drills.manage` |
| `Read` | `coach.attendance.read` |
| `Manage` | `coach.attendance.manage` |
| `Read` | `coach.training-groups.read` |
| `Manage` | `coach.training-groups.manage` |
| `Read` | `coach.coach-assignments.read` |
| `Manage` | `coach.coach-assignments.manage` |
| `Read` | `coach.development-objectives.read` |
| `Manage` | `coach.development-objectives.manage` |
| `Read` | `coach.training-programmes.read` |
| `Manage` | `coach.training-programmes.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
