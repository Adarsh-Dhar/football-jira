# Permissions matrix — facilities infrastructure maintenance

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `fac.facilities.read` |
| `Manage` | `fac.facilities.manage` |
| `Read` | `fac.bookings.read` |
| `Manage` | `fac.bookings.manage` |
| `Approve` | `fac.bookings.approve` |
| `Read` | `fac.repair-requests.read` |
| `Manage` | `fac.repair-requests.manage` |
| `Read` | `fac.maintenance-schedules.read` |
| `Manage` | `fac.maintenance-schedules.manage` |
| `Read` | `fac.inspections.read` |
| `Manage` | `fac.inspections.manage` |
| `Read` | `fac.assets.read` |
| `Manage` | `fac.assets.manage` |
| `Read` | `fac.contractors.read` |
| `Manage` | `fac.contractors.manage` |
| `Read` | `fac.incidents.read` |
| `Manage` | `fac.incidents.manage` |
| `Read` | `fac.cleaning-schedules.read` |
| `Manage` | `fac.cleaning-schedules.manage` |
| `Read` | `fac.vehicles.read` |
| `Manage` | `fac.vehicles.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
