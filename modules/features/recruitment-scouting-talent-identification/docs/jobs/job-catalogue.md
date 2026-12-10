# Job catalogue — recruitment scouting talent identification

13 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `scouting-reports.stale-record-review` | `scouting-reports.stale-record-review` | DAY | Open scouting-reports records untouched for more than 30 days. |
| `trials.stale-record-review` | `trials.stale-record-review` | DAY | Open trials records untouched for more than 30 days. |
| `targets.stale-record-review` | `targets.stale-record-review` | DAY | Open targets records untouched for more than 30 days. |
| `shortlists.stale-record-review` | `shortlists.stale-record-review` | DAY | Open shortlists records untouched for more than 30 days. |
| `due-diligence.stale-record-review` | `due-diligence.stale-record-review` | DAY | Open due-diligence records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished recruit_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending recruit_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `meetings.stale-record-review` | `meetings.stale-record-review` | DAY | Open meetings records untouched for more than 30 days. |
| `scouting-assignments.stale-record-review` | `scouting-assignments.stale-record-review` | DAY | Open scouting-assignments records untouched for more than 30 days. |
| `approvals.stale-record-review` | `approvals.stale-record-review` | DAY | Open approvals records untouched for more than 30 days. |
| `medical-requests.stale-record-review` | `medical-requests.stale-record-review` | DAY | Open medical-requests records untouched for more than 30 days. |
| `reports.stale-record-review` | `reports.stale-record-review` | DAY | Open reports records untouched for more than 30 days. |

Jobs are defined with `defineRecruitJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
