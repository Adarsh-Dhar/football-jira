# Permissions matrix — fixture matchweek manager

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `fixt.competitions.read` |
| `Manage` | `fixt.competitions.manage` |
| `Read` | `fixt.fixtures.read` |
| `Manage` | `fixt.fixtures.manage` |
| `Read` | `fixt.matchweeks.read` |
| `Manage` | `fixt.matchweeks.manage` |
| `Read` | `fixt.matchweek-tasks.read` |
| `Manage` | `fixt.matchweek-tasks.manage` |
| `Read` | `fixt.kickoff-changes.read` |
| `Manage` | `fixt.kickoff-changes.manage` |
| `Read` | `fixt.restricted.matchday-squads.read` |
| `Manage` | `fixt.restricted.matchday-squads.manage` |
| `Approve` | `fixt.restricted.matchday-squads.approve` |
| `Read` | `fixt.match-reports.read` |
| `Manage` | `fixt.match-reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
