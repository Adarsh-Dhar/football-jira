# ReturnToTraining workflow — injury management rehabilitation

Route base: `/return-to-training` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `in_progress` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_RETURN_TO_TRAINING_INVALID_TRANSITION`.

## Actions

- `return-to-training.create`
- `return-to-training.update`

## Events

`injury.return_to_training.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
