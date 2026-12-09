# medical-performance-coordination

Status: scaffold (all endpoints return 501).
Guide source: Navigation 04 - Club Operations (Medical Operations).
Permission prefix: `medp.` (restricted resources use `medp.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Medical appointment scheduling (no clinical content) | `/appointments` | `medp_appointments` | restricted |
| Medical staff rota | `/staff-rosters` | `medp_staff_rosters` |  |
| Authorised availability received from medical system | `/availability-feed` | `medp_availability_feed` |  |
| Medical assessment for signings / returns | `/clearance-requests` | `medp_clearance_requests` | restricted + approval |
| Pre-season screening and fitness-test coordination | `/screening-schedules` | `medp_screening_schedules` |  |
| Matchday medical cover | `/matchday-cover` | `medp_matchday_cover` |  |
| Medical facility bookings | `/treatment-rooms` | `medp_treatment_rooms` |  |
| Medical supplies inventory | `/supplies` | `medp_supplies` |  |
| Links to the external medical platform | `/system-links` | `medp_system_links` | restricted |
| Cross-department medical tasks | `/coordination-tasks` | `medp_coordination_tasks` |  |

Also generated: `medp_audit_logs`, `medp_event_outbox`.

## Notes

No diagnoses or clinical notes are stored here. All clinical data stays in the secured medical platform.

Not built: services, repositories, jobs, events, integrations, tests.
