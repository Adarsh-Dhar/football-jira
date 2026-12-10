# Contracts workflow — contracts transfers registration

Route base: `/contracts` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `active` → `expired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_CONTRACTS_INVALID_TRANSITION`.

## Actions

- `contracts.approve`
- `contracts.create`
- `contracts.update`

## Events

`ctr.contracts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
