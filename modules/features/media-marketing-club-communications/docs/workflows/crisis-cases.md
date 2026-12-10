# CrisisCases workflow — media marketing club communications

Route base: `/crisis-cases` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `contained` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_CRISIS_CASES_INVALID_TRANSITION`.

## Actions

- `crisis-cases.create`
- `crisis-cases.resolve`
- `crisis-cases.update`

## Events

`mktg.crisis_cases.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
