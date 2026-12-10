# RelocationAssistance workflow — player welfare personal support

Route base: `/relocation-assistance` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `in_progress` → `complete`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_RELOCATION_ASSISTANCE_INVALID_TRANSITION`.

## Actions

- `relocation-assistance.create`
- `relocation-assistance.update`

## Events

`welf.relocation_assistance.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
