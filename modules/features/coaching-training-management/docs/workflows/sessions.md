# Sessions workflow — coaching training management

Route base: `/sessions` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_SESSIONS_INVALID_TRANSITION`.

## Actions

- `sessions.create`
- `sessions.update`

## Events

`coach.sessions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
