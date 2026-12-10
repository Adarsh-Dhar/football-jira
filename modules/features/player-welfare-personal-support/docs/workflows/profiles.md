# Profiles workflow — player welfare personal support

Route base: `/profiles` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_PROFILES_INVALID_TRANSITION`.

## Actions

- `profiles.create`
- `profiles.update`

## Events

`welf.profiles.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
