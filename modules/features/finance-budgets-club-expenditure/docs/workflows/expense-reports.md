# ExpenseReports workflow — finance budgets club expenditure

Route base: `/expense-reports` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `submitted` → `approved` → `reimbursed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_EXPENSE_REPORTS_INVALID_TRANSITION`.

## Actions

- `expense-reports.approve`
- `expense-reports.create`
- `expense-reports.reject`
- `expense-reports.update`

## Events

`fin.expense_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
