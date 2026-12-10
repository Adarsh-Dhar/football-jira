# Job catalogue — contracts transfers registration

20 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `loans.active-loan-review` | `loans.active-loan-review` | DAY | Active loans and their end dates for recall planning. |
| `loans.ending-loan-review` | `loans.ending-loan-review` | DAY | Active loans ending within the next 14 days. |
| `contracts.expiring-contract-review` | `contracts.expiring-contract-review` | DAY | Approved/active contracts expiring within the next 60 days. |
| `contracts.stale-draft-review` | `contracts.stale-draft-review` | DAY | Draft contracts untouched for more than 30 days. |
| `agents.inactive-agent-review` | `agents.inactive-agent-review` | WEEK | Inactive agents in the directory for periodic review. |
| `transfers.stale-negotiation-review` | `transfers.stale-negotiation-review` | DAY | Transfers stuck in negotiation for more than 21 days. |
| `transfers.approved-not-completed-review` | `transfers.approved-not-completed-review` | DAY | Approved transfers not completed within 7 days. |
| `renewals.due-renewal-review` | `renewals.due-renewal-review` | DAY | Open renewals due within the next 30 days. |
| `renewals.overdue-renewal-review` | `renewals.overdue-renewal-review` | DAY | Open renewals whose due date has passed. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished ctr_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending ctr_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `work-permits.expiring-permit-review` | `work-permits.expiring-permit-review` | DAY | Granted work permits expiring within 60 days. |
| `work-permits.pending-permit-review` | `work-permits.pending-permit-review` | DAY | Work permit applications awaiting a decision for 14+ days. |
| `obligations.due-obligation-review` | `obligations.due-obligation-review` | DAY | Pending obligations due within the next 30 days. |
| `obligations.overdue-obligation-review` | `obligations.overdue-obligation-review` | DAY | Pending obligations past their due date. |
| `transfer-windows.upcoming-window-review` | `transfer-windows.upcoming-window-review` | DAY | Transfer windows opening within the next 14 days. |
| `transfer-windows.closing-soon-review` | `transfer-windows.closing-soon-review` | HOUR | Open transfer windows closing within 48 hours. |
| `registrations.pending-registration-review` | `registrations.pending-registration-review` | DAY | Pending registrations awaiting submission. |
| `registrations.due-soon-registration-review` | `registrations.due-soon-registration-review` | DAY | Registrations due within the next 14 days. |

Jobs are defined with `defineCtrJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
