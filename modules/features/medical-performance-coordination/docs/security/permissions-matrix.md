# Permissions matrix — medical performance coordination

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `medp.restricted.appointments.read` |
| `Manage` | `medp.restricted.appointments.manage` |
| `Read` | `medp.staff-rosters.read` |
| `Manage` | `medp.staff-rosters.manage` |
| `Read` | `medp.availability-feed.read` |
| `Manage` | `medp.availability-feed.manage` |
| `Read` | `medp.restricted.clearance-requests.read` |
| `Manage` | `medp.restricted.clearance-requests.manage` |
| `Approve` | `medp.restricted.clearance-requests.approve` |
| `Read` | `medp.screening-schedules.read` |
| `Manage` | `medp.screening-schedules.manage` |
| `Read` | `medp.matchday-cover.read` |
| `Manage` | `medp.matchday-cover.manage` |
| `Read` | `medp.treatment-rooms.read` |
| `Manage` | `medp.treatment-rooms.manage` |
| `Read` | `medp.supplies.read` |
| `Manage` | `medp.supplies.manage` |
| `Read` | `medp.restricted.system-links.read` |
| `Manage` | `medp.restricted.system-links.manage` |
| `Read` | `medp.coordination-tasks.read` |
| `Manage` | `medp.coordination-tasks.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
