# TrainingLoads workflow — player performance sports science

Route base: `/training-loads` under `/modules/player-performance-sports-science`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `training-loads.create`
- `training-loads.update`

## Events

`perf.training_loads.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
