# Reports workflow — injury management rehabilitation

Route base: `/reports` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `generated`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_REPORTS_INVALID_TRANSITION`.

## Actions

- `reports.create`
- `reports.update`

## Events

`injury.reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
