# Objectives workflow — player performance sports science

Route base: `/objectives` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `achieved` → `dropped`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_OBJECTIVES_INVALID_TRANSITION`.

## Actions

- `objectives.create`
- `objectives.update`

## Events

`perf.objectives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
