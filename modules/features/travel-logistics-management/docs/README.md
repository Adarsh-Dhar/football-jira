# travel-logistics-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 04 - Club Operations (Travel & Logistics).
Permission prefix: `logi.` (restricted resources use `logi.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Player and staff travel; Match postponed | `/trips` | `logi_trips` |  |
| Team itineraries | `/itineraries` | `logi_itineraries` |  |
| Flights and transport bookings | `/bookings` | `logi_bookings` |  |
| Who is travelling | `/traveller-manifest` | `logi_traveller_manifest` |  |
| Airport and ground transfers | `/transfers` | `logi_transfers` |  |
| Equipment transportation | `/equipment-shipments` | `logi_equipment_shipments` |  |
| International travel documentation checks | `/travel-documents` | `logi_travel_documents` | restricted |
| Travel disruption management | `/disruptions` | `logi_disruptions` |  |
| Travel safety procedures | `/travel-safety-plans` | `logi_travel_safety_plans` |  + approval |

Also generated: `logi_audit_logs`, `logi_event_outbox`.

## Notes

Boundary with travel-accommodation-relocation: this module owns trips, bookings and disruptions; accommodation, relocation and visas live there.

Not built: services, repositories, jobs, events, integrations, tests.
