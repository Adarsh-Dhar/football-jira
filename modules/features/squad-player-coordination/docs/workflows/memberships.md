# Memberships workflow — squad player coordination

Route base: `/memberships` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_MEMBERSHIPS_INVALID_TRANSITION`.

## Actions

- `memberships.create`
- `memberships.update`

## Events

`squad.memberships.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
