# Statements workflow — player pr personal branding reputation

Route base: `/statements` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `legal_review` → `approved` → `issued`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_STATEMENTS_INVALID_TRANSITION`.

## Actions

- `statements.approve`
- `statements.create`
- `statements.reject`
- `statements.update`

## Events

`ppr.statements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
