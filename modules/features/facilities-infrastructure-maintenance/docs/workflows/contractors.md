# Contractors workflow — facilities infrastructure maintenance

Route base: `/contractors` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `inactive`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_CONTRACTORS_INVALID_TRANSITION`.

## Actions

- `contractors.create`
- `contractors.update`

## Events

`fac.contractors.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
