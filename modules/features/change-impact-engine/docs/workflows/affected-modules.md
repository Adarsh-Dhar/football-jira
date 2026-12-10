# AffectedModules workflow — change impact engine

Route base: `/affected-modules` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `acknowledged` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_AFFECTED_MODULES_INVALID_TRANSITION`.

## Actions

- `affected-modules.create`
- `affected-modules.update`

## Events

`impact.affected_modules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
