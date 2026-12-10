# Rsvps workflow — team culture social activities team bonding

Route base: `/rsvps` under `/modules/team-culture-social-activities-team-bonding`.

## Lifecycle

Status values (DB CHECK constraint):

`invited` → `accepted` → `declined` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CULTURE_RSVPS_INVALID_TRANSITION`.

## Actions

- `rsvps.create`
- `rsvps.update`

## Events

`culture.rsvps.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
