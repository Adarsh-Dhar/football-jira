# Invoices workflow — finance budgets club expenditure

Route base: `/invoices` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `approved` → `paid` → `disputed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_INVOICES_INVALID_TRANSITION`.

## Actions

- `invoices.approve`
- `invoices.create`
- `invoices.reject`
- `invoices.update`

## Events

`fin.invoices.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
