# ReadinessChecklists workflow — kit equipment management

Route base: `/readiness-checklists` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `complete`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_READINESS_CHECKLISTS_INVALID_TRANSITION`.

## Actions

- `readiness-checklists.create`
- `readiness-checklists.update`

## Events

`kit.readiness_checklists.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
