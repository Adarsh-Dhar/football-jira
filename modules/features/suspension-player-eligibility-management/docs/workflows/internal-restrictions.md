# InternalRestrictions workflow — suspension player eligibility management

Route base: `/internal-restrictions` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `lifted`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_INTERNAL_RESTRICTIONS_INVALID_TRANSITION`.

## Actions

- `internal-restrictions.approve`
- `internal-restrictions.create`
- `internal-restrictions.reject`
- `internal-restrictions.update`

## Events

`elig.internal_restrictions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
