# Permissions matrix — club events hospitality community engagement

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `cevent.events.read` |
| `Manage` | `cevent.events.manage` |
| `Read` | `cevent.registrations.read` |
| `Manage` | `cevent.registrations.manage` |
| `Read` | `cevent.guests.read` |
| `Manage` | `cevent.guests.manage` |
| `Read` | `cevent.appearances.read` |
| `Manage` | `cevent.appearances.manage` |
| `Approve` | `cevent.appearances.approve` |
| `Read` | `cevent.hospitality-packages.read` |
| `Manage` | `cevent.hospitality-packages.manage` |
| `Read` | `cevent.partners.read` |
| `Manage` | `cevent.partners.manage` |
| `Read` | `cevent.expenditure.read` |
| `Manage` | `cevent.expenditure.manage` |
| `Read` | `cevent.event-reports.read` |
| `Manage` | `cevent.event-reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
