# Assets workflow — facilities infrastructure maintenance

Route base: `/assets` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`in_service` → `repair` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_ASSETS_INVALID_TRANSITION`.

## Actions

- `assets.create`
- `assets.update`

## Events

`fac.assets.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
