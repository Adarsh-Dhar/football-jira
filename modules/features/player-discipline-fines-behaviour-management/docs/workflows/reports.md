# Reports workflow — player discipline fines behaviour management

Route base: `/reports` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `generated`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_REPORTS_INVALID_TRANSITION`.

## Actions

- `reports.create`
- `reports.update`

## Events

`disc.reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
