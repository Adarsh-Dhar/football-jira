# RelocationTasks workflow — travel accommodation relocation

Route base: `/relocation-tasks` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_RELOCATION_TASKS_INVALID_TRANSITION`.

## Actions

- `relocation-tasks.create`
- `relocation-tasks.update`

## Events

`accom.relocation_tasks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
