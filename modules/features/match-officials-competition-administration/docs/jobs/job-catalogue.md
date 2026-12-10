# Job catalogue — match officials competition administration

13 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `eligibility-checks.stale-record-review` | `eligibility-checks.stale-record-review` | DAY | Open eligibility-checks records untouched for more than 30 days. |
| `appeal-deadlines.stale-record-review` | `appeal-deadlines.stale-record-review` | DAY | Open appeal-deadlines records untouched for more than 30 days. |
| `disciplinary-notices.stale-record-review` | `disciplinary-notices.stale-record-review` | DAY | Open disciplinary-notices records untouched for more than 30 days. |
| `competition-rules.stale-record-review` | `competition-rules.stale-record-review` | DAY | Open competition-rules records untouched for more than 30 days. |
| `match-documents.stale-record-review` | `match-documents.stale-record-review` | DAY | Open match-documents records untouched for more than 30 days. |
| `competition-registrations.stale-record-review` | `competition-registrations.stale-record-review` | DAY | Open competition-registrations records untouched for more than 30 days. |
| `deadlines.stale-record-review` | `deadlines.stale-record-review` | DAY | Open deadlines records untouched for more than 30 days. |
| `match-officials.record-count` | `match-officials.record-count` | WEEK | Weekly row count for match-officials (capacity review). |
| `admin-reports.stale-record-review` | `admin-reports.stale-record-review` | DAY | Open admin-reports records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished comp_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending comp_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `correspondence.record-count` | `correspondence.record-count` | WEEK | Weekly row count for correspondence (capacity review). |

Jobs are defined with `defineCompJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
