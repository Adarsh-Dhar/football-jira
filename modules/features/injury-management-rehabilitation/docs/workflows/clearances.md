# Clearances workflow — injury management rehabilitation

Route base: `/clearances` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `cleared` → `withheld`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_CLEARANCES_INVALID_TRANSITION`.

## Actions

- `clearances.approve`
- `clearances.create`
- `clearances.reject`
- `clearances.update`

## Events

`injury.clearances.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
