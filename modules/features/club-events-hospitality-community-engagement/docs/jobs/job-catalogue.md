# Job catalogue — club events hospitality community engagement

11 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `hospitality-packages.stale-record-review` | `hospitality-packages.stale-record-review` | DAY | Open hospitality-packages records untouched for more than 30 days. |
| `appearances.stale-record-review` | `appearances.stale-record-review` | DAY | Open appearances records untouched for more than 30 days. |
| `partners.stale-record-review` | `partners.stale-record-review` | DAY | Open partners records untouched for more than 30 days. |
| `event-reports.stale-record-review` | `event-reports.stale-record-review` | DAY | Open event-reports records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished cevent_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending cevent_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `events.stale-record-review` | `events.stale-record-review` | DAY | Open events records untouched for more than 30 days. |
| `expenditure.record-count` | `expenditure.record-count` | WEEK | Weekly row count for expenditure (capacity review). |
| `registrations.stale-record-review` | `registrations.stale-record-review` | DAY | Open registrations records untouched for more than 30 days. |
| `guests.stale-record-review` | `guests.stale-record-review` | DAY | Open guests records untouched for more than 30 days. |

Jobs are defined with `defineCeventJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
