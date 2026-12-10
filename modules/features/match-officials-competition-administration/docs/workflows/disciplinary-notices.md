# DisciplinaryNotices workflow — match officials competition administration

Route base: `/disciplinary-notices` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `acknowledged` → `appealed` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_DISCIPLINARY_NOTICES_INVALID_TRANSITION`.

## Actions

- `disciplinary-notices.create`
- `disciplinary-notices.update`

## Events

`comp.disciplinary_notices.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
