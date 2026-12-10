# Job catalogue — player relations management

16 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `grievances.stale-record-review` | `grievances.stale-record-review` | DAY | Open grievances records untouched for more than 30 days. |
| `concerns-requests.stale-record-review` | `concerns-requests.stale-record-review` | DAY | Open concerns-requests records untouched for more than 30 days. |
| `exit-interviews.stale-record-review` | `exit-interviews.stale-record-review` | DAY | Open exit-interviews records untouched for more than 30 days. |
| `leadership-group.stale-record-review` | `leadership-group.stale-record-review` | DAY | Open leadership-group records untouched for more than 30 days. |
| `contract-discussions.stale-record-review` | `contract-discussions.stale-record-review` | DAY | Open contract-discussions records untouched for more than 30 days. |
| `feedback-sessions.stale-record-review` | `feedback-sessions.stale-record-review` | DAY | Open feedback-sessions records untouched for more than 30 days. |
| `agent-communications.record-count` | `agent-communications.record-count` | WEEK | Weekly row count for agent-communications (capacity review). |
| `recognitions.record-count` | `recognitions.record-count` | WEEK | Weekly row count for recognitions (capacity review). |
| `surveys.stale-record-review` | `surveys.stale-record-review` | DAY | Open surveys records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished rel_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending rel_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `meetings.stale-record-review` | `meetings.stale-record-review` | DAY | Open meetings records untouched for more than 30 days. |
| `survey-responses.record-count` | `survey-responses.record-count` | WEEK | Weekly row count for survey-responses (capacity review). |
| `development-objectives.stale-record-review` | `development-objectives.stale-record-review` | DAY | Open development-objectives records untouched for more than 30 days. |
| `mentoring.stale-record-review` | `mentoring.stale-record-review` | DAY | Open mentoring records untouched for more than 30 days. |

Jobs are defined with `defineRelJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
