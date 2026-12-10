# IntegrityReports workflow — club ethics conduct compliance

Route base: `/integrity-reports` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `reviewing` → `escalated` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_INTEGRITY_REPORTS_INVALID_TRANSITION`.

## Actions

- `integrity-reports.create`
- `integrity-reports.update`

## Events

`ethics.integrity_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
