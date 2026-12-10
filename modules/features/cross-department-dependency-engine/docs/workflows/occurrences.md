# Occurrences workflow — cross department dependency engine

Route base: `/occurrences` under `/modules/cross-department-dependency-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `dispatched` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEP_OCCURRENCES_INVALID_TRANSITION`.

## Actions

- `occurrences.create`
- `occurrences.update`

## Events

`dep.occurrences.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
