# CoachAssignments workflow — coaching training management

Route base: `/coach-assignments` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`assigned` → `confirmed` → `declined`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_COACH_ASSIGNMENTS_INVALID_TRANSITION`.

## Actions

- `coach-assignments.create`
- `coach-assignments.update`

## Events

`coach.coach_assignments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
