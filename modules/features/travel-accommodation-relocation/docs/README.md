# travel-accommodation-relocation

Status: scaffold (all endpoints return 501).
Guide source: Section 16 - Travel, Accommodation & Relocation (accommodation and relocation).
Permission prefix: `accom.` (restricted resources use `accom.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Hotel management; Local accommodation support | `/accommodations` | `accom_accommodations` |  |
| Hotel and housing reservations | `/reservations` | `accom_reservations` |  + approval |
| Room allocations | `/room-allocations` | `accom_room_allocations` |  |
| Relocation for incoming players and staff | `/relocation-cases` | `accom_relocation_cases` |  |
| Relocation checklist | `/relocation-tasks` | `accom_relocation_tasks` |  |
| Visa and work-permit workflows | `/visa-applications` | `accom_visa_applications` | restricted |
| Family travel coordination | `/family-travel` | `accom_family_travel` | restricted |
| Housing search support | `/housing-support` | `accom_housing_support` |  |

Also generated: `accom_audit_logs`, `accom_event_outbox`.

## Notes

Overlaps with travel-logistics-management. Boundary used here: this module owns accommodation, relocation and visas; travel-logistics owns trips, itineraries, bookings and disruptions.

Not built: services, repositories, jobs, events, integrations, tests.
