# Incidents workflow — player discipline fines behaviour management

Route base: `/incidents` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `under_review` → `sanction_proposed` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_INCIDENTS_INVALID_TRANSITION`.

## Actions

- `incidents.create`
- `incidents.update`

## Events

`disc.incidents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
