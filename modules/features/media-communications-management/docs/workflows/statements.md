# Statements workflow — media communications management

Route base: `/statements` under `/modules/media-communications-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `legal_review` → `approved` → `released`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDIA_STATEMENTS_INVALID_TRANSITION`.

## Actions

- `statements.approve`
- `statements.create`
- `statements.update`

## Events

`media.statements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
