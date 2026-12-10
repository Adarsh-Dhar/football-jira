# Accommodations workflow — travel accommodation relocation

Route base: `/accommodations` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `inactive`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_ACCOMMODATIONS_INVALID_TRANSITION`.

## Actions

- `accommodations.create`
- `accommodations.update`

## Events

`accom.accommodations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
