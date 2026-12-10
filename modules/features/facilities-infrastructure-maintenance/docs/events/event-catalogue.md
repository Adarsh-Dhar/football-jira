# Event catalogue — facilities infrastructure maintenance

Domain events emitted by this module (49 types).

| Event key | Name |
|---|---|
| `assets.created` | `fac.assets.created` |
| `assets.updated` | `fac.assets.updated` |
| `assets.in_service` | `fac.assets.in_service` |
| `assets.repair` | `fac.assets.repair` |
| `assets.retired` | `fac.assets.retired` |
| `bookings.created` | `fac.bookings.created` |
| `bookings.updated` | `fac.bookings.updated` |
| `bookings.requested` | `fac.bookings.requested` |
| `bookings.confirmed` | `fac.bookings.confirmed` |
| `bookings.cancelled` | `fac.bookings.cancelled` |
| `cleaningSchedules.created` | `fac.cleaning_schedules.created` |
| `cleaningSchedules.updated` | `fac.cleaning_schedules.updated` |
| `cleaningSchedules.scheduled` | `fac.cleaning_schedules.scheduled` |
| `cleaningSchedules.done` | `fac.cleaning_schedules.done` |
| `contractors.created` | `fac.contractors.created` |
| `contractors.updated` | `fac.contractors.updated` |
| `contractors.active` | `fac.contractors.active` |
| `contractors.inactive` | `fac.contractors.inactive` |
| `facilities.created` | `fac.facilities.created` |
| `facilities.updated` | `fac.facilities.updated` |
| `facilities.operational` | `fac.facilities.operational` |
| `facilities.limited` | `fac.facilities.limited` |
| `facilities.closed` | `fac.facilities.closed` |
| `incidents.created` | `fac.incidents.created` |
| `incidents.updated` | `fac.incidents.updated` |
| `incidents.reported` | `fac.incidents.reported` |
| `incidents.investigating` | `fac.incidents.investigating` |
| `incidents.closed` | `fac.incidents.closed` |
| `inspections.created` | `fac.inspections.created` |
| `inspections.updated` | `fac.inspections.updated` |
| `inspections.scheduled` | `fac.inspections.scheduled` |
| `inspections.passed` | `fac.inspections.passed` |
| `inspections.failed` | `fac.inspections.failed` |
| `maintenanceSchedules.created` | `fac.maintenance_schedules.created` |
| `maintenanceSchedules.updated` | `fac.maintenance_schedules.updated` |
| `maintenanceSchedules.scheduled` | `fac.maintenance_schedules.scheduled` |
| `maintenanceSchedules.done` | `fac.maintenance_schedules.done` |
| `maintenanceSchedules.overdue` | `fac.maintenance_schedules.overdue` |
| `repairRequests.created` | `fac.repair_requests.created` |
| `repairRequests.updated` | `fac.repair_requests.updated` |
| `repairRequests.open` | `fac.repair_requests.open` |
| `repairRequests.assigned` | `fac.repair_requests.assigned` |
| `repairRequests.in_progress` | `fac.repair_requests.in_progress` |
| `repairRequests.resolved` | `fac.repair_requests.resolved` |
| `vehicles.created` | `fac.vehicles.created` |
| `vehicles.updated` | `fac.vehicles.updated` |
| `vehicles.available` | `fac.vehicles.available` |
| `vehicles.in_use` | `fac.vehicles.in_use` |
| `vehicles.maintenance` | `fac.vehicles.maintenance` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
