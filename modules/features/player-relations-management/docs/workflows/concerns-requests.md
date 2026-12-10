# ConcernsRequests workflow — player relations management

Route base: `/concerns-requests` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_CONCERNS_REQUESTS_INVALID_TRANSITION`.

## Actions

- `concerns-requests.create`
- `concerns-requests.update`

## Events

`rel.concerns_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
