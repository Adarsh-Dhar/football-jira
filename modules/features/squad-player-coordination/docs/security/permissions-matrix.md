# Permissions matrix — squad player coordination

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `squad.players.read` |
| `Manage` | `squad.players.manage` |
| `Read` | `squad.squads.read` |
| `Manage` | `squad.squads.manage` |
| `Read` | `squad.memberships.read` |
| `Manage` | `squad.memberships.manage` |
| `Read` | `squad.availability.read` |
| `Manage` | `squad.availability.manage` |
| `Read` | `squad.selections.read` |
| `Manage` | `squad.selections.manage` |
| `Approve` | `squad.selections.approve` |
| `Read` | `squad.onboarding-tasks.read` |
| `Manage` | `squad.onboarding-tasks.manage` |
| `Read` | `squad.calendars.read` |
| `Manage` | `squad.calendars.manage` |
| `Read` | `squad.restricted.emergency-contacts.read` |
| `Manage` | `squad.restricted.emergency-contacts.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
