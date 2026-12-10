# Job catalogue — media communications management

7 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `press-conferences.stale-record-review` | `press-conferences.stale-record-review` | DAY | Open press-conferences records untouched for more than 30 days. |
| `statements.stale-record-review` | `statements.stale-record-review` | DAY | Open statements records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished media_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending media_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `media-requests.stale-record-review` | `media-requests.stale-record-review` | DAY | Open media-requests records untouched for more than 30 days. |
| `accreditations.stale-record-review` | `accreditations.stale-record-review` | DAY | Open accreditations records untouched for more than 30 days. |

Jobs are defined with `defineMediaJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
