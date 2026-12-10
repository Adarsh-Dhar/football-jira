# TransferWindows workflow — contracts transfers registration

Route base: `/transfer-windows` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`upcoming` → `open` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_TRANSFER_WINDOWS_INVALID_TRANSITION`.

## Actions

- `transfer-windows.create`
- `transfer-windows.update`

## Events

`ctr.transfer_windows.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
