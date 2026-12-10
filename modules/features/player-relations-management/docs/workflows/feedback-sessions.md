# FeedbackSessions workflow — player relations management

Route base: `/feedback-sessions` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_FEEDBACK_SESSIONS_INVALID_TRANSITION`.

## Actions

- `feedback-sessions.create`
- `feedback-sessions.update`

## Events

`rel.feedback_sessions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
