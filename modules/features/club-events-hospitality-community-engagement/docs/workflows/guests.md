# Guests workflow — club events hospitality community engagement

Route base: `/guests` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`invited` → `confirmed` → `declined` → `attended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_GUESTS_INVALID_TRANSITION`.

## Actions

- `guests.create`
- `guests.update`

## Events

`cevent.guests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
