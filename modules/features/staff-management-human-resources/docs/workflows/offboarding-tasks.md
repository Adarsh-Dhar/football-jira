# OffboardingTasks workflow — staff management human resources

Route base: `/offboarding-tasks` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_OFFBOARDING_TASKS_INVALID_TRANSITION`.

## Actions

- `offboarding-tasks.create`
- `offboarding-tasks.update`

## Events

`hr.offboarding_tasks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
