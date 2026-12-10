# Meetings workflow — recruitment scouting talent identification

Route base: `/meetings` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_MEETINGS_INVALID_TRANSITION`.

## Actions

- `meetings.create`
- `meetings.update`

## Events

`recruit.meetings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
