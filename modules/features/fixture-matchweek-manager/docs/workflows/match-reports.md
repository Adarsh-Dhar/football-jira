# MatchReports workflow — fixture matchweek manager

Route base: `/match-reports` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `final`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_MATCH_REPORTS_INVALID_TRANSITION`.

## Actions

- `match-reports.create`
- `match-reports.update`

## Events

`fixt.match_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
