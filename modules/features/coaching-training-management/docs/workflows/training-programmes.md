# TrainingProgrammes workflow — coaching training management

Route base: `/training-programmes` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_TRAINING_PROGRAMMES_INVALID_TRANSITION`.

## Actions

- `training-programmes.create`
- `training-programmes.update`

## Events

`coach.training_programmes.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
