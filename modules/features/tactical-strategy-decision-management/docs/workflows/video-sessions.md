# VideoSessions workflow — tactical strategy decision management

Route base: `/video-sessions` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `held`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `TACT_VIDEO_SESSIONS_INVALID_TRANSITION`.

## Actions

- `video-sessions.create`
- `video-sessions.update`

## Events

`tact.video_sessions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
