# ProductionRequests workflow — media marketing club communications

Route base: `/production-requests` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `assigned` → `delivered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_PRODUCTION_REQUESTS_INVALID_TRANSITION`.

## Actions

- `production-requests.create`
- `production-requests.update`

## Events

`mktg.production_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
