# Suggestions workflow — ai football operations intelligence

Route base: `/suggestions` under `/modules/ai-football-operations-intelligence`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `accepted` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AIOPS_SUGGESTIONS_INVALID_TRANSITION`.

## Actions

- `suggestions.accept`
- `suggestions.create`
- `suggestions.reject`
- `suggestions.update`

## Events

`aiops.suggestions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
