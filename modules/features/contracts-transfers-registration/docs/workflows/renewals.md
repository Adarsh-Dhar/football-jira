# Renewals workflow — contracts transfers registration

Route base: `/renewals` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `agreed` → `declined`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_RENEWALS_INVALID_TRANSITION`.

## Actions

- `renewals.create`
- `renewals.update`

## Events

`ctr.renewals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
