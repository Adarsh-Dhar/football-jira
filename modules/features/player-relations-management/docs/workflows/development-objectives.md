# DevelopmentObjectives workflow — player relations management

Route base: `/development-objectives` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `achieved` → `dropped`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_DEVELOPMENT_OBJECTIVES_INVALID_TRANSITION`.

## Actions

- `development-objectives.create`
- `development-objectives.update`

## Events

`rel.development_objectives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
