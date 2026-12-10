# MediaRequests workflow — media communications management

Route base: `/media-requests` under `/modules/media-communications-management`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `approved` → `declined`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDIA_MEDIA_REQUESTS_INVALID_TRANSITION`.

## Actions

- `media-requests.approve`
- `media-requests.create`
- `media-requests.update`

## Events

`media.media_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
