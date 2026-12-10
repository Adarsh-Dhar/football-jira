# Announcements workflow — communication internal collaboration

Route base: `/announcements` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `published`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_ANNOUNCEMENTS_INVALID_TRANSITION`.

## Actions

- `announcements.approve`
- `announcements.create`
- `announcements.publish`
- `announcements.update`

## Events

`comms.announcements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
