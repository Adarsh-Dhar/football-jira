# Job catalogue — facilities infrastructure maintenance

13 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `bookings.stale-record-review` | `bookings.stale-record-review` | DAY | Open bookings records untouched for more than 30 days. |
| `cleaning-schedules.stale-record-review` | `cleaning-schedules.stale-record-review` | DAY | Open cleaning-schedules records untouched for more than 30 days. |
| `inspections.stale-record-review` | `inspections.stale-record-review` | DAY | Open inspections records untouched for more than 30 days. |
| `maintenance-schedules.stale-record-review` | `maintenance-schedules.stale-record-review` | DAY | Open maintenance-schedules records untouched for more than 30 days. |
| `vehicles.stale-record-review` | `vehicles.stale-record-review` | DAY | Open vehicles records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished fac_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending fac_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `assets.stale-record-review` | `assets.stale-record-review` | DAY | Open assets records untouched for more than 30 days. |
| `contractors.stale-record-review` | `contractors.stale-record-review` | DAY | Open contractors records untouched for more than 30 days. |
| `repair-requests.stale-record-review` | `repair-requests.stale-record-review` | DAY | Open repair-requests records untouched for more than 30 days. |
| `facilities.stale-record-review` | `facilities.stale-record-review` | DAY | Open facilities records untouched for more than 30 days. |
| `incidents.stale-record-review` | `incidents.stale-record-review` | DAY | Open incidents records untouched for more than 30 days. |

Jobs are defined with `defineFacJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
