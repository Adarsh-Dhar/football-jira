# FamilySupport workflow — player welfare personal support

Route base: `/family-support` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `in_progress` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_FAMILY_SUPPORT_INVALID_TRANSITION`.

## Actions

- `family-support.create`
- `family-support.update`

## Events

`welf.family_support.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
