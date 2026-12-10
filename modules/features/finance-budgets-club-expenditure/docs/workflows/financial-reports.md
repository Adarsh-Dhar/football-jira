# FinancialReports workflow — finance budgets club expenditure

Route base: `/financial-reports` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `generated`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_FINANCIAL_REPORTS_INVALID_TRANSITION`.

## Actions

- `financial-reports.create`
- `financial-reports.update`

## Events

`fin.financial_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
