# CareerDevelopment workflow — player welfare personal support

Route base: `/career-development` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_CAREER_DEVELOPMENT_INVALID_TRANSITION`.

## Actions

- `career-development.create`
- `career-development.update`

## Events

`welf.career_development.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
