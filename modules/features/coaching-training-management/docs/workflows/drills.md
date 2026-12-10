# Drills workflow — coaching training management

Route base: `/drills` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_DRILLS_INVALID_TRANSITION`.

## Actions

- `drills.create`
- `drills.update`

## Events

`coach.drills.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
