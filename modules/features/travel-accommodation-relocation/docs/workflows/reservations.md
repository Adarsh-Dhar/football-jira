# Reservations workflow — travel accommodation relocation

Route base: `/reservations` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_RESERVATIONS_INVALID_TRANSITION`.

## Actions

- `reservations.approve`
- `reservations.create`
- `reservations.reject`
- `reservations.update`

## Events

`accom.reservations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
