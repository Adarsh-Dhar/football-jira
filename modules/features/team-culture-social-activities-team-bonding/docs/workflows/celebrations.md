# Celebrations workflow — team culture social activities team bonding

Route base: `/celebrations` under `/modules/team-culture-social-activities-team-bonding`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CULTURE_CELEBRATIONS_INVALID_TRANSITION`.

## Actions

- `celebrations.create`
- `celebrations.update`

## Events

`culture.celebrations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
