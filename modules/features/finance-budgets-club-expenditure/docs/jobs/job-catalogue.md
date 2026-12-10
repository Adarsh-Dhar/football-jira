# Job catalogue — finance budgets club expenditure

12 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `budget-lines.record-count` | `budget-lines.record-count` | WEEK | Weekly row count for budget-lines (capacity review). |
| `expense-reports.stale-record-review` | `expense-reports.stale-record-review` | DAY | Open expense-reports records untouched for more than 30 days. |
| `suppliers.stale-record-review` | `suppliers.stale-record-review` | DAY | Open suppliers records untouched for more than 30 days. |
| `invoices.stale-record-review` | `invoices.stale-record-review` | DAY | Open invoices records untouched for more than 30 days. |
| `purchase-requests.stale-record-review` | `purchase-requests.stale-record-review` | DAY | Open purchase-requests records untouched for more than 30 days. |
| `budgets.stale-record-review` | `budgets.stale-record-review` | DAY | Open budgets records untouched for more than 30 days. |
| `financial-reports.stale-record-review` | `financial-reports.stale-record-review` | DAY | Open financial-reports records untouched for more than 30 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished fin_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending fin_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `expenditures.record-count` | `expenditures.record-count` | WEEK | Weekly row count for expenditures (capacity review). |
| `fine-fund-ledger.record-count` | `fine-fund-ledger.record-count` | WEEK | Weekly row count for fine-fund-ledger (capacity review). |

Jobs are defined with `defineFinJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
