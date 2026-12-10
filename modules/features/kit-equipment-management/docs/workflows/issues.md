# Issues workflow — kit equipment management

Route base: `/issues` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`issued` → `returned` → `lost`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_ISSUES_INVALID_TRANSITION`.

## Actions

- `issues.create`
- `issues.update`

## Events

`kit.issues.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
