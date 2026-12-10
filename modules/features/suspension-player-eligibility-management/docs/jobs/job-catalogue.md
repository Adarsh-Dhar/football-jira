# Job catalogue — suspension player eligibility management

15 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `card-events.threshold-review` | `card-events.threshold-review` | DAY | Flag players nearing their competition's yellow-card threshold. |
| `squad-alerts.open-review` | `squad-alerts.open-review` | DAY | Review squad alerts left open for more than 24 hours. |
| `eligibility-checks.warning-review` | `eligibility-checks.warning-review` | DAY | Review ineligible and warning eligibility checks recorded in the last 7 days. |
| `threshold-rules.draft-review` | `threshold-rules.draft-review` | WEEK | Review threshold rule drafts that have waited over 14 days for approval. |
| `suspension-matches.unserved-review` | `suspension-matches.unserved-review` | DAY | Review suspension match records still unserved on open suspensions. |
| `appeals.deadline-reminder` | `appeals.deadline-reminder` | DAY | Remind about open appeals whose deadline falls within 3 days. |
| `appeals.overdue-review` | `appeals.overdue-review` | DAY | Review open appeals whose deadline has already passed. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | HOUR | Report pending and failed elig_event_outbox backlog counts. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain elig_event_outbox through the module event runtime. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | WEEK | Count elig_audit_logs entries written in the last 7 days. |
| `reports.generate-pending` | `reports.generate-pending` | HOUR | Generate squad eligibility reports that are still in requested state. |
| `suspensions.expiry-scan` | `suspensions.expiry-scan` | HOUR | Mark active suspensions as served once enough fixtures are served, and emit suspension.served events. |
| `suspensions.stale-pending-review` | `suspensions.stale-pending-review` | DAY | Review suspensions stuck in pending for more than 7 days. |
| `internal-restrictions.expiry-review` | `internal-restrictions.expiry-review` | DAY | Review approved internal restrictions ending within 7 days or already past their end date. |
| `internal-restrictions.pending-approval-review` | `internal-restrictions.pending-approval-review` | DAY | Review internal restrictions pending approval for more than 48 hours. |

Jobs are defined with `defineEligJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
