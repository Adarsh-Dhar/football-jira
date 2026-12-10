# FitnessTests workflow — player performance sports science

Route base: `/fitness-tests` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_FITNESS_TESTS_INVALID_TRANSITION`.

## Actions

- `fitness-tests.create`
- `fitness-tests.update`

## Events

`perf.fitness_tests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
