# ExitInterviews workflow — player relations management

Route base: `/exit-interviews` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_EXIT_INTERVIEWS_INVALID_TRANSITION`.

## Actions

- `exit-interviews.create`
- `exit-interviews.update`

## Events

`rel.exit_interviews.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
