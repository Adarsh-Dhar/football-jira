# Incidents workflow — facilities infrastructure maintenance

Route base: `/incidents` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `investigating` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_INCIDENTS_INVALID_TRANSITION`.

## Actions

- `incidents.create`
- `incidents.update`

## Events

`fac.incidents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
