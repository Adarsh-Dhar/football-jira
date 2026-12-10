# Bookings workflow — travel logistics management

Route base: `/bookings` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_BOOKINGS_INVALID_TRANSITION`.

## Actions

- `bookings.create`
- `bookings.update`

## Events

`logi.bookings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
