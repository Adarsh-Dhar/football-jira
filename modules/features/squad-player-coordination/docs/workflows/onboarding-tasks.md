# OnboardingTasks workflow — squad player coordination

Route base: `/onboarding-tasks` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done` → `blocked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_ONBOARDING_TASKS_INVALID_TRANSITION`.

## Actions

- `onboarding-tasks.create`
- `onboarding-tasks.update`

## Events

`squad.onboarding_tasks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
