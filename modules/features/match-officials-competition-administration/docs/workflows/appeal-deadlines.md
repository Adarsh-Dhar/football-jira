# AppealDeadlines workflow — match officials competition administration

Route base: `/appeal-deadlines` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `submitted` → `expired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_APPEAL_DEADLINES_INVALID_TRANSITION`.

## Actions

- `appeal-deadlines.create`
- `appeal-deadlines.update`

## Events

`comp.appeal_deadlines.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
