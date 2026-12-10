# FamilyTravel workflow — travel accommodation relocation

Route base: `/family-travel` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_FAMILY_TRAVEL_INVALID_TRANSITION`.

## Actions

- `family-travel.create`
- `family-travel.update`

## Events

`accom.family_travel.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
