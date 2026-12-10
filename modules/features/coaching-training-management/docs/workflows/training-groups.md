# TrainingGroups workflow — coaching training management

Route base: `/training-groups` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_TRAINING_GROUPS_INVALID_TRANSITION`.

## Actions

- `training-groups.create`
- `training-groups.update`

## Events

`coach.training_groups.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
