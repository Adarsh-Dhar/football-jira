# Job catalogue — player pr personal branding reputation

15 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `media-training.record-count` | `media-training.record-count` | WEEK | Weekly row count for media-training (capacity review). |
| `brand-profiles.stale-record-review` | `brand-profiles.stale-record-review` | DAY | Open brand-profiles records untouched for more than 30 days. |
| `asset-library.stale-record-review` | `asset-library.stale-record-review` | DAY | Open asset-library records untouched for more than 30 days. |
| `media-appearances.stale-record-review` | `media-appearances.stale-record-review` | DAY | Open media-appearances records untouched for more than 30 days. |
| `briefings.record-count` | `briefings.record-count` | WEEK | Weekly row count for briefings (capacity review). |
| `brand-partnerships.stale-record-review` | `brand-partnerships.stale-record-review` | DAY | Open brand-partnerships records untouched for more than 30 days. |
| `statements.stale-record-review` | `statements.stale-record-review` | DAY | Open statements records untouched for more than 30 days. |
| `content-calendar.stale-record-review` | `content-calendar.stale-record-review` | DAY | Open content-calendar records untouched for more than 30 days. |
| `image-rights-consents.stale-record-review` | `image-rights-consents.stale-record-review` | DAY | Open image-rights-consents records untouched for more than 30 days. |
| `sponsor-obligations.stale-record-review` | `sponsor-obligations.stale-record-review` | DAY | Open sponsor-obligations records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished ppr_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending ppr_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `reputation-incidents.stale-record-review` | `reputation-incidents.stale-record-review` | DAY | Open reputation-incidents records untouched for more than 30 days. |
| `media-requests.stale-record-review` | `media-requests.stale-record-review` | DAY | Open media-requests records untouched for more than 30 days. |

Jobs are defined with `definePprJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
