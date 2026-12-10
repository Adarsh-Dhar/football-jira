# GiftsHospitality workflow — club ethics conduct compliance

Route base: `/gifts-hospitality` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`disclosed` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_GIFTS_HOSPITALITY_INVALID_TRANSITION`.

## Actions

- `gifts-hospitality.approve`
- `gifts-hospitality.create`
- `gifts-hospitality.reject`
- `gifts-hospitality.update`

## Events

`ethics.gifts_hospitality.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
