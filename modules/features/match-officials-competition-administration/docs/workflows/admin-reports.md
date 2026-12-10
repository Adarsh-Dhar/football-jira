# AdminReports workflow — match officials competition administration

Route base: `/admin-reports` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `generated`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_ADMIN_REPORTS_INVALID_TRANSITION`.

## Actions

- `admin-reports.create`
- `admin-reports.update`

## Events

`comp.admin_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
