# Transfers workflow — travel logistics management

Route base: `/transfers` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_TRANSFERS_INVALID_TRANSITION`.

## Actions

- `transfers.create`
- `transfers.update`

## Events

`logi.transfers.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
