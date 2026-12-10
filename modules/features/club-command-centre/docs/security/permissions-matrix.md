# Permissions matrix — club command centre

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `cmd.briefings.read` |
| `Manage` | `cmd.briefings.manage` |
| `Read` | `cmd.calendar-events.read` |
| `Manage` | `cmd.calendar-events.manage` |
| `Read` | `cmd.notifications.read` |
| `Manage` | `cmd.notifications.manage` |
| `Read` | `cmd.kpis.read` |
| `Manage` | `cmd.kpis.manage` |
| `Read` | `cmd.widgets.read` |
| `Manage` | `cmd.widgets.manage` |
| `Read` | `cmd.reports.read` |
| `Manage` | `cmd.reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
