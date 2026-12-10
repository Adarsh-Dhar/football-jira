# CheckIns workflow — player welfare personal support

Route base: `/check-ins` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `completed` → `missed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_CHECK_INS_INVALID_TRANSITION`.

## Actions

- `check-ins.create`
- `check-ins.update`

## Events

`welf.check_ins.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
