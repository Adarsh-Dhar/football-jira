# Queries workflow — ai football operations intelligence

Route base: `/queries` under `/modules/ai-football-operations-intelligence`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `answered` → `refused`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AIOPS_QUERIES_INVALID_TRANSITION`.

## Actions

- `queries.create`
- `queries.update`

## Events

`aiops.queries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
