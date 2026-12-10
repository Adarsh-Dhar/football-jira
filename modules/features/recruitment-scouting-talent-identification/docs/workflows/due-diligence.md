# DueDiligence workflow — recruitment scouting talent identification

Route base: `/due-diligence` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `cleared` → `flagged`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_DUE_DILIGENCE_INVALID_TRANSITION`.

## Actions

- `due-diligence.create`
- `due-diligence.update`

## Events

`recruit.due_diligence.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
