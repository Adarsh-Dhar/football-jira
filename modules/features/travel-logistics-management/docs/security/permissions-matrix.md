# Permissions matrix — travel logistics management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `logi.trips.read` |
| `Manage` | `logi.trips.manage` |
| `Read` | `logi.itineraries.read` |
| `Manage` | `logi.itineraries.manage` |
| `Read` | `logi.bookings.read` |
| `Manage` | `logi.bookings.manage` |
| `Read` | `logi.traveller-manifest.read` |
| `Manage` | `logi.traveller-manifest.manage` |
| `Read` | `logi.transfers.read` |
| `Manage` | `logi.transfers.manage` |
| `Read` | `logi.equipment-shipments.read` |
| `Manage` | `logi.equipment-shipments.manage` |
| `Read` | `logi.restricted.travel-documents.read` |
| `Manage` | `logi.restricted.travel-documents.manage` |
| `Read` | `logi.disruptions.read` |
| `Manage` | `logi.disruptions.manage` |
| `Read` | `logi.travel-safety-plans.read` |
| `Manage` | `logi.travel-safety-plans.manage` |
| `Approve` | `logi.travel-safety-plans.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
