# HousingSupport workflow — travel accommodation relocation

Route base: `/housing-support` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_HOUSING_SUPPORT_INVALID_TRANSITION`.

## Actions

- `housing-support.create`
- `housing-support.update`

## Events

`accom.housing_support.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
