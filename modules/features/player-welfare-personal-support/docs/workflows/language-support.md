# LanguageSupport workflow — player welfare personal support

Route base: `/language-support` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_LANGUAGE_SUPPORT_INVALID_TRANSITION`.

## Actions

- `language-support.create`
- `language-support.update`

## Events

`welf.language_support.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
