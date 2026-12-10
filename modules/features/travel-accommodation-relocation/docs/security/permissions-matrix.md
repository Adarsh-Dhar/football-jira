# Permissions matrix — travel accommodation relocation

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `accom.accommodations.read` |
| `Manage` | `accom.accommodations.manage` |
| `Read` | `accom.reservations.read` |
| `Manage` | `accom.reservations.manage` |
| `Approve` | `accom.reservations.approve` |
| `Read` | `accom.room-allocations.read` |
| `Manage` | `accom.room-allocations.manage` |
| `Read` | `accom.relocation-cases.read` |
| `Manage` | `accom.relocation-cases.manage` |
| `Read` | `accom.relocation-tasks.read` |
| `Manage` | `accom.relocation-tasks.manage` |
| `Read` | `accom.restricted.visa-applications.read` |
| `Manage` | `accom.restricted.visa-applications.manage` |
| `Read` | `accom.restricted.family-travel.read` |
| `Manage` | `accom.restricted.family-travel.manage` |
| `Read` | `accom.housing-support.read` |
| `Manage` | `accom.housing-support.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
