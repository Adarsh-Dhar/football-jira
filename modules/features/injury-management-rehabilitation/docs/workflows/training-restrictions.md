# TrainingRestrictions workflow — injury management rehabilitation

Route base: `/training-restrictions` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `lifted`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_TRAINING_RESTRICTIONS_INVALID_TRANSITION`.

## Actions

- `training-restrictions.create`
- `training-restrictions.update`

## Events

`injury.training_restrictions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
