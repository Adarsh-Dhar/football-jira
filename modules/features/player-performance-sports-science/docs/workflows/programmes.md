# Programmes workflow — player performance sports science

Route base: `/programmes` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_PROGRAMMES_INVALID_TRANSITION`.

## Actions

- `programmes.create`
- `programmes.update`

## Events

`perf.programmes.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
