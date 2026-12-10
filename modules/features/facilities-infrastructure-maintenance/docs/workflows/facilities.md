# Facilities workflow — facilities infrastructure maintenance

Route base: `/facilities` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`operational` → `limited` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_FACILITIES_INVALID_TRANSITION`.

## Actions

- `facilities.create`
- `facilities.update`

## Events

`fac.facilities.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
