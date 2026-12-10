# Incidents workflow — matchday operations incident centre

Route base: `/incidents` under `/modules/matchday-operations-incident-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `triaged` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MDAY_INCIDENTS_INVALID_TRANSITION`.

## Actions

- `incidents.create`
- `incidents.resolve`
- `incidents.update`

## Events

`mday.incidents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
