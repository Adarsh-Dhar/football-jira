# WhistleblowingReports workflow — club ethics conduct compliance

Route base: `/whistleblowing-reports` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `triaged` → `investigating` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_WHISTLEBLOWING_REPORTS_INVALID_TRANSITION`.

## Actions

- `whistleblowing-reports.create`
- `whistleblowing-reports.update`

## Events

`ethics.whistleblowing_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
