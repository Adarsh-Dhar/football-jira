# Job catalogue — travel logistics management

12 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `disruptions.stale-record-review` | `disruptions.stale-record-review` | DAY | Open disruptions records untouched for more than 30 days. |
| `travel-documents.stale-record-review` | `travel-documents.stale-record-review` | DAY | Open travel-documents records untouched for more than 30 days. |
| `bookings.stale-record-review` | `bookings.stale-record-review` | DAY | Open bookings records untouched for more than 30 days. |
| `equipment-shipments.stale-record-review` | `equipment-shipments.stale-record-review` | DAY | Open equipment-shipments records untouched for more than 30 days. |
| `transfers.stale-record-review` | `transfers.stale-record-review` | DAY | Open transfers records untouched for more than 30 days. |
| `itineraries.stale-record-review` | `itineraries.stale-record-review` | DAY | Open itineraries records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished logi_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending logi_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `traveller-manifest.stale-record-review` | `traveller-manifest.stale-record-review` | DAY | Open traveller-manifest records untouched for more than 30 days. |
| `trips.stale-record-review` | `trips.stale-record-review` | DAY | Open trips records untouched for more than 30 days. |
| `travel-safety-plans.stale-record-review` | `travel-safety-plans.stale-record-review` | DAY | Open travel-safety-plans records untouched for more than 30 days. |

Jobs are defined with `defineLogiJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
