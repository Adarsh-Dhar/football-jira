# Obligations workflow — contracts transfers registration

Route base: `/obligations` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `met` → `lapsed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_OBLIGATIONS_INVALID_TRANSITION`.

## Actions

- `obligations.create`
- `obligations.update`

## Events

`ctr.obligations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
