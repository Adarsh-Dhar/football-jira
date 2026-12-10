# Appeals workflow — suspension player eligibility management

Route base: `/appeals` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `upheld` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_APPEALS_INVALID_TRANSITION`.

## Actions

- `appeals.create`
- `appeals.update`

## Events

`elig.appeals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
