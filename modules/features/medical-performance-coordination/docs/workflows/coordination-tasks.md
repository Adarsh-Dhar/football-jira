# CoordinationTasks workflow — medical performance coordination

Route base: `/coordination-tasks` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_COORDINATION_TASKS_INVALID_TRANSITION`.

## Actions

- `coordination-tasks.create`
- `coordination-tasks.update`

## Events

`medp.coordination_tasks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
