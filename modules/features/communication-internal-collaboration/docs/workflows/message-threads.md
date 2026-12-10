# MessageThreads workflow — communication internal collaboration

Route base: `/message-threads` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_MESSAGE_THREADS_INVALID_TRANSITION`.

## Actions

- `message-threads.create`
- `message-threads.update`

## Events

`comms.message_threads.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
