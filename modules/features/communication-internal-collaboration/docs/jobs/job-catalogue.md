# Job catalogue — communication internal collaboration

10 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `escalations.stale-record-review` | `escalations.stale-record-review` | DAY | Open escalations records untouched for more than 30 days. |
| `action-items.stale-record-review` | `action-items.stale-record-review` | DAY | Open action-items records untouched for more than 30 days. |
| `announcements.stale-record-review` | `announcements.stale-record-review` | DAY | Open announcements records untouched for more than 30 days. |
| `acknowledgements.stale-record-review` | `acknowledgements.stale-record-review` | DAY | Open acknowledgements records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished comms_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending comms_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `meetings.stale-record-review` | `meetings.stale-record-review` | DAY | Open meetings records untouched for more than 30 days. |
| `message-threads.stale-record-review` | `message-threads.stale-record-review` | DAY | Open message-threads records untouched for more than 30 days. |
| `shared-documents.stale-record-review` | `shared-documents.stale-record-review` | DAY | Open shared-documents records untouched for more than 30 days. |

Jobs are defined with `defineCommsJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
