# Trips workflow — travel logistics management

Route base: `/trips` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`planning` → `confirmed` → `in_progress` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_TRIPS_INVALID_TRANSITION`.

## Actions

- `trips.create`
- `trips.update`

## Events

`logi.trips.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
