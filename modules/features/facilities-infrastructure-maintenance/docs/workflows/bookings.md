# Bookings workflow — facilities infrastructure maintenance

Route base: `/bookings` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_BOOKINGS_INVALID_TRANSITION`.

## Actions

- `bookings.approve`
- `bookings.create`
- `bookings.reject`
- `bookings.update`

## Events

`fac.bookings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
