# SupportRequests workflow — player welfare personal support

Route base: `/support-requests` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `assigned` → `in_progress` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_SUPPORT_REQUESTS_INVALID_TRANSITION`.

## Actions

- `support-requests.create`
- `support-requests.update`

## Events

`welf.support_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
