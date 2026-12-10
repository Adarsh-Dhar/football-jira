# FitnessResults workflow — player performance sports science

Route base: `/fitness-results` under `/modules/player-performance-sports-science`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `fitness-results.create`
- `fitness-results.update`

## Events

`perf.fitness_results.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
