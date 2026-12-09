# facilities-infrastructure-maintenance

Status: scaffold (all endpoints return 501).
Guide source: Section 15 - Facilities, Infrastructure & Maintenance.
Permission prefix: `fac.` (restricted resources use `fac.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Training ground, pitches, gym, dressing rooms, medical, catering | `/facilities` | `fac_facilities` |  |
| Facility booking | `/bookings` | `fac_bookings` |  + approval |
| Repair requests | `/repair-requests` | `fac_repair_requests` |  |
| Pitch/gym/facility maintenance | `/maintenance-schedules` | `fac_maintenance_schedules` |  |
| Safety inspections | `/inspections` | `fac_inspections` |  |
| Asset inventory; Equipment storage | `/assets` | `fac_assets` |  |
| Contractor coordination | `/contractors` | `fac_contractors` |  |
| Facility incident reporting | `/incidents` | `fac_incidents` |  |
| Cleaning schedules | `/cleaning-schedules` | `fac_cleaning_schedules` |  |
| Vehicle management | `/vehicles` | `fac_vehicles` |  |

Also generated: `fac_audit_logs`, `fac_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
