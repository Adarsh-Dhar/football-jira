# Meetings workflow — communication internal collaboration

Route base: `/meetings` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_MEETINGS_INVALID_TRANSITION`.

## Actions

- `meetings.create`
- `meetings.update`

## Events

`comms.meetings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
