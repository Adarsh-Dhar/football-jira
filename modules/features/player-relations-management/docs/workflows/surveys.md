# Surveys workflow — player relations management

Route base: `/surveys` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `open` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_SURVEYS_INVALID_TRANSITION`.

## Actions

- `surveys.create`
- `surveys.update`

## Events

`rel.surveys.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
