# Deadlines workflow — match officials competition administration

Route base: `/deadlines` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `submitted` → `expired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_DEADLINES_INVALID_TRANSITION`.

## Actions

- `deadlines.create`
- `deadlines.update`

## Events

`comp.deadlines.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
