# DevelopmentObjectives workflow — coaching training management

Route base: `/development-objectives` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `achieved` → `dropped`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_DEVELOPMENT_OBJECTIVES_INVALID_TRANSITION`.

## Actions

- `development-objectives.create`
- `development-objectives.update`

## Events

`coach.development_objectives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
