# MatchweekTasks workflow — fixture matchweek manager

Route base: `/matchweek-tasks` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done` → `blocked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_MATCHWEEK_TASKS_INVALID_TRANSITION`.

## Actions

- `matchweek-tasks.create`
- `matchweek-tasks.update`

## Events

`fixt.matchweek_tasks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
