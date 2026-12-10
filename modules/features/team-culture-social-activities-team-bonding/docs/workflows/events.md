# Events workflow — team culture social activities team bonding

Route base: `/events` under `/modules/team-culture-social-activities-team-bonding`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `confirmed` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CULTURE_EVENTS_INVALID_TRANSITION`.

## Actions

- `events.create`
- `events.update`

## Events

`culture.events.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
