# Transfers workflow — contracts transfers registration

Route base: `/transfers` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`negotiating` → `approved` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_TRANSFERS_INVALID_TRANSITION`.

## Actions

- `transfers.approve`
- `transfers.create`
- `transfers.update`

## Events

`ctr.transfers.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
