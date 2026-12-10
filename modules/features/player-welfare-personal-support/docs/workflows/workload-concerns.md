# WorkloadConcerns workflow — player welfare personal support

Route base: `/workload-concerns` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`flagged` → `acknowledged` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_WORKLOAD_CONCERNS_INVALID_TRANSITION`.

## Actions

- `workload-concerns.create`
- `workload-concerns.update`

## Events

`welf.workload_concerns.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
