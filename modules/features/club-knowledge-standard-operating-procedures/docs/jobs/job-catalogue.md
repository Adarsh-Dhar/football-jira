# Job catalogue — club knowledge standard operating procedures

9 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `procedures.stale-record-review` | `procedures.stale-record-review` | DAY | Open procedures records untouched for more than 30 days. |
| `document-versions.record-count` | `document-versions.record-count` | WEEK | Weekly row count for document-versions (capacity review). |
| `checklists.stale-record-review` | `checklists.stale-record-review` | DAY | Open checklists records untouched for more than 30 days. |
| `acknowledgements.record-count` | `acknowledgements.record-count` | WEEK | Weekly row count for acknowledgements (capacity review). |
| `templates.stale-record-review` | `templates.stale-record-review` | DAY | Open templates records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished sop_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending sop_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `documents.stale-record-review` | `documents.stale-record-review` | DAY | Open documents records untouched for more than 30 days. |

Jobs are defined with `defineSopJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
