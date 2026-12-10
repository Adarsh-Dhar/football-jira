# Interviews workflow — media marketing club communications

Route base: `/interviews` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_INTERVIEWS_INVALID_TRANSITION`.

## Actions

- `interviews.create`
- `interviews.update`

## Events

`mktg.interviews.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
