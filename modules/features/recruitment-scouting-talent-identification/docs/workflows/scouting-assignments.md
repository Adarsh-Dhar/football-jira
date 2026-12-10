# ScoutingAssignments workflow — recruitment scouting talent identification

Route base: `/scouting-assignments` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`assigned` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_SCOUTING_ASSIGNMENTS_INVALID_TRANSITION`.

## Actions

- `scouting-assignments.complete`
- `scouting-assignments.create`
- `scouting-assignments.update`

## Events

`recruit.scouting_assignments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
