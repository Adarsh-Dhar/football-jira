# MediaRequests workflow — player pr personal branding reputation

Route base: `/media-requests` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `approved` → `declined` → `scheduled` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_MEDIA_REQUESTS_INVALID_TRANSITION`.

## Actions

- `media-requests.approve`
- `media-requests.create`
- `media-requests.reject`
- `media-requests.update`

## Events

`ppr.media_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
