# Vehicles workflow — facilities infrastructure maintenance

Route base: `/vehicles` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`available` → `in_use` → `maintenance`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_VEHICLES_INVALID_TRANSITION`.

## Actions

- `vehicles.create`
- `vehicles.update`

## Events

`fac.vehicles.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
