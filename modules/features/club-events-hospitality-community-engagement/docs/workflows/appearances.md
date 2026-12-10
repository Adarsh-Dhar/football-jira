# Appearances workflow — club events hospitality community engagement

Route base: `/appearances` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `declined` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_APPEARANCES_INVALID_TRANSITION`.

## Actions

- `appearances.approve`
- `appearances.create`
- `appearances.reject`
- `appearances.update`

## Events

`cevent.appearances.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
