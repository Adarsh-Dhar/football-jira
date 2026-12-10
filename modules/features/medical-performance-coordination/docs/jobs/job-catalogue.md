# Job catalogue — medical performance coordination

23 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `coordination-tasks.due-soon` | `coordination-tasks.due-soon` | HOUR | Coordination tasks due within 48 hours. |
| `coordination-tasks.overdue-tasks` | `coordination-tasks.overdue-tasks` | DAY | Open coordination tasks past their due date. |
| `clearance-requests.pending-decision` | `clearance-requests.pending-decision` | DAY | Clearance requests awaiting a decision for over 3 days. |
| `clearance-requests.upcoming-assessment` | `clearance-requests.upcoming-assessment` | DAY | Clearance requests scheduled for assessment soon. |
| `appointments.upcoming-appointments` | `appointments.upcoming-appointments` | HOUR | Medical appointments scheduled in the next 48 hours. |
| `appointments.unresolved-past-appointments` | `appointments.unresolved-past-appointments` | DAY | Appointments still 'scheduled' more than 24h after their time. |
| `system-links.stale-links` | `system-links.stale-links` | DAY | Active system links older than 90 days for review. |
| `system-links.orphaned-links` | `system-links.orphaned-links` | DAY | Active system links with no associated player. |
| `treatment-rooms.upcoming-bookings` | `treatment-rooms.upcoming-bookings` | HOUR | Treatment room bookings starting within 48 hours. |
| `treatment-rooms.stale-bookings` | `treatment-rooms.stale-bookings` | DAY | Treatment room bookings past their end still 'booked'. |
| `staff-rosters.upcoming-shifts` | `staff-rosters.upcoming-shifts` | DAY | Medical staff shifts in the next 7 days. |
| `staff-rosters.roster-review` | `staff-rosters.roster-review` | DAY | Roster entries older than 30 days for review. |
| `supplies.low-stock` | `supplies.low-stock` | DAY | Supply items at or below their reorder level. |
| `supplies.unmanaged-items` | `supplies.unmanaged-items` | DAY | Supply items with no quantity tracking. |
| `availability-feed.pending-review` | `availability-feed.pending-review` | HOUR | Availability feed entries awaiting review for over 24 hours. |
| `availability-feed.stale-received` | `availability-feed.stale-received` | DAY | Availability feed entries still 'received' after 7 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished medp_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending medp_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `matchday-cover.unconfirmed-cover` | `matchday-cover.unconfirmed-cover` | HOUR | Matchday cover requests unconfirmed for over 24 hours. |
| `matchday-cover.stale-cover-requests` | `matchday-cover.stale-cover-requests` | DAY | Matchday cover requests open for over 7 days. |
| `screening-schedules.upcoming-screening` | `screening-schedules.upcoming-screening` | DAY | Screening sessions planned within the next 14 days. |
| `screening-schedules.unclosed-screening` | `screening-schedules.unclosed-screening` | DAY | Screening schedules past their date still 'planned'. |

Jobs are defined with `defineMedpJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
