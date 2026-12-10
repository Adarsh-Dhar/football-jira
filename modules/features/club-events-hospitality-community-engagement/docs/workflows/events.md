# Events workflow — club events hospitality community engagement

Route base: `/events` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `confirmed` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_EVENTS_INVALID_TRANSITION`.

## Actions

- `events.create`
- `events.update`

## Events

`cevent.events.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
