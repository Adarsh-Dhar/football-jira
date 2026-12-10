# Registrations workflow — club events hospitality community engagement

Route base: `/registrations` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`registered` → `attended` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_REGISTRATIONS_INVALID_TRANSITION`.

## Actions

- `registrations.create`
- `registrations.update`

## Events

`cevent.registrations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
