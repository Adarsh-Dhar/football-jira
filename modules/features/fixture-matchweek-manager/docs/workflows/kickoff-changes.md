# KickoffChanges workflow — fixture matchweek manager

Route base: `/kickoff-changes` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `confirmed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_KICKOFF_CHANGES_INVALID_TRANSITION`.

## Actions

- `kickoff-changes.create`
- `kickoff-changes.update`

## Events

`fixt.kickoff_changes.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
