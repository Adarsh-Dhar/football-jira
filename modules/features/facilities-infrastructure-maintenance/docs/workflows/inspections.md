# Inspections workflow — facilities infrastructure maintenance

Route base: `/inspections` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `passed` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_INSPECTIONS_INVALID_TRANSITION`.

## Actions

- `inspections.create`
- `inspections.update`

## Events

`fac.inspections.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
