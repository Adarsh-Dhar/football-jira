# Job catalogue — security safety risk management

10 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `procedures.stale-record-review` | `procedures.stale-record-review` | DAY | Open procedures records untouched for more than 30 days. |
| `visitors.stale-record-review` | `visitors.stale-record-review` | DAY | Open visitors records untouched for more than 30 days. |
| `security-plans.stale-record-review` | `security-plans.stale-record-review` | DAY | Open security-plans records untouched for more than 30 days. |
| `inspections.stale-record-review` | `inspections.stale-record-review` | DAY | Open inspections records untouched for more than 30 days. |
| `access-passes.stale-record-review` | `access-passes.stale-record-review` | DAY | Open access-passes records untouched for more than 30 days. |
| `risks.stale-record-review` | `risks.stale-record-review` | DAY | Open risks records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished sec_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending sec_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `incidents.stale-record-review` | `incidents.stale-record-review` | DAY | Open incidents records untouched for more than 30 days. |

Jobs are defined with `defineSecJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
