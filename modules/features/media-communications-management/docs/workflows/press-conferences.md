# PressConferences workflow — media communications management

Route base: `/press-conferences` under `/modules/media-communications-management`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDIA_PRESS_CONFERENCES_INVALID_TRANSITION`.

## Actions

- `press-conferences.create`
- `press-conferences.update`

## Events

`media.press_conferences.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
