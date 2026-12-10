# PurchaseRequests workflow — finance budgets club expenditure

Route base: `/purchase-requests` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`submitted` → `approved` → `rejected` → `ordered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_PURCHASE_REQUESTS_INVALID_TRANSITION`.

## Actions

- `purchase-requests.approve`
- `purchase-requests.create`
- `purchase-requests.reject`
- `purchase-requests.update`

## Events

`fin.purchase_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
