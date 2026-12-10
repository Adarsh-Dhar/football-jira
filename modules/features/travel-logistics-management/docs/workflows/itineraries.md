# Itineraries workflow — travel logistics management

Route base: `/itineraries` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `published`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_ITINERARIES_INVALID_TRANSITION`.

## Actions

- `itineraries.create`
- `itineraries.update`

## Events

`logi.itineraries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
