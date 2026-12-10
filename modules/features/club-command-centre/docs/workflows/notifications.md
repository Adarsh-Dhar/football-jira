# Notifications workflow — club command centre

Route base: `/notifications` under `/modules/club-command-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`unread` → `read` → `dismissed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CMD_NOTIFICATIONS_INVALID_TRANSITION`.

## Actions

- `notifications.create`
- `notifications.update`

## Events

`cmd.notifications.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
