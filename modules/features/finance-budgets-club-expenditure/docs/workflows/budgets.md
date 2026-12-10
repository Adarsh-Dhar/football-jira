# Budgets workflow — finance budgets club expenditure

Route base: `/budgets` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_BUDGETS_INVALID_TRANSITION`.

## Actions

- `budgets.approve`
- `budgets.create`
- `budgets.reject`
- `budgets.update`

## Events

`fin.budgets.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
