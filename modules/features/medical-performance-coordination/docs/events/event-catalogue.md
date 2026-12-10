# Event catalogue — medical performance coordination

Domain events emitted by this module (37 types).

| Event key | Name |
|---|---|
| `appointments.created` | `medp.appointment.created` |
| `appointments.updated` | `medp.appointment.updated` |
| `appointments.rescheduled` | `medp.appointment.rescheduled` |
| `appointments.completed` | `medp.appointment.completed` |
| `appointments.cancelled` | `medp.appointment.cancelled` |
| `appointments.noShow` | `medp.appointment.no_show` |
| `staffRosters.created` | `medp.staff_roster.created` |
| `staffRosters.updated` | `medp.staff_roster.updated` |
| `availabilityFeed.received` | `medp.availability.received` |
| `availabilityFeed.updated` | `medp.availability.updated` |
| `availabilityFeed.applied` | `medp.availability.applied` |
| `availabilityFeed.rejected` | `medp.availability.rejected` |
| `clearanceRequests.requested` | `medp.clearance.requested` |
| `clearanceRequests.updated` | `medp.clearance.updated` |
| `clearanceRequests.scheduled` | `medp.clearance.scheduled` |
| `clearanceRequests.approved` | `medp.clearance.approved` |
| `clearanceRequests.rejected` | `medp.clearance.rejected` |
| `clearanceRequests.completed` | `medp.clearance.completed` |
| `clearanceRequests.cancelled` | `medp.clearance.cancelled` |
| `screeningSchedules.planned` | `medp.screening.planned` |
| `screeningSchedules.updated` | `medp.screening.updated` |
| `screeningSchedules.completed` | `medp.screening.completed` |
| `screeningSchedules.cancelled` | `medp.screening.cancelled` |
| `matchdayCover.requested` | `medp.matchday_cover.requested` |
| `matchdayCover.updated` | `medp.matchday_cover.updated` |
| `matchdayCover.confirmed` | `medp.matchday_cover.confirmed` |
| `treatmentRooms.booked` | `medp.treatment_room.booked` |
| `treatmentRooms.updated` | `medp.treatment_room.updated` |
| `treatmentRooms.released` | `medp.treatment_room.released` |
| `supplies.created` | `medp.supply.created` |
| `supplies.updated` | `medp.supply.updated` |
| `systemLinks.created` | `medp.system_link.created` |
| `systemLinks.updated` | `medp.system_link.updated` |
| `systemLinks.revoked` | `medp.system_link.revoked` |
| `coordinationTasks.created` | `medp.coordination_task.created` |
| `coordinationTasks.updated` | `medp.coordination_task.updated` |
| `coordinationTasks.statusChanged` | `medp.coordination_task.status_changed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
