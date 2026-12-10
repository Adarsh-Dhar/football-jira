# PerformanceReports workflow — media marketing club communications

Route base: `/performance-reports` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `ready`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_PERFORMANCE_REPORTS_INVALID_TRANSITION`.

## Actions

- `performance-reports.create`
- `performance-reports.update`

## Events

`mktg.performance_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
