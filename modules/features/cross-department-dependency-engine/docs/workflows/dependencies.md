# Dependencies workflow — cross department dependency engine

Route base: `/dependencies` under `/modules/cross-department-dependency-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`waiting` → `satisfied` → `blocked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEP_DEPENDENCIES_INVALID_TRANSITION`.

## Actions

- `dependencies.create`
- `dependencies.resolve`
- `dependencies.update`

## Events

`dep.dependencies.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
