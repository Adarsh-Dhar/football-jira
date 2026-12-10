# Grievances workflow — player welfare personal support

Route base: `/grievances` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `under_review` → `resolved` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_GRIEVANCES_INVALID_TRANSITION`.

## Actions

- `grievances.create`
- `grievances.update`

## Events

`welf.grievances.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
