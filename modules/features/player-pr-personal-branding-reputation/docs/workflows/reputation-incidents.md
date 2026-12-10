# ReputationIncidents workflow — player pr personal branding reputation

Route base: `/reputation-incidents` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `assessing` → `responding` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_REPUTATION_INCIDENTS_INVALID_TRANSITION`.

## Actions

- `reputation-incidents.create`
- `reputation-incidents.update`

## Events

`ppr.reputation_incidents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
