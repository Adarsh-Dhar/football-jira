# BoardReports workflow — club structure hierarchy governance

Route base: `/board-reports` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `final`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_BOARD_REPORTS_INVALID_TRANSITION`.

## Actions

- `board-reports.create`
- `board-reports.update`

## Events

`gov.board_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
