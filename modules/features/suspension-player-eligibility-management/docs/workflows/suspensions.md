# Suspensions workflow — suspension player eligibility management

Route base: `/suspensions` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `active` → `served` → `overturned`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_SUSPENSIONS_INVALID_TRANSITION`.

## Actions

- `suspensions.create`
- `suspensions.update`

## Events

`elig.suspensions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
