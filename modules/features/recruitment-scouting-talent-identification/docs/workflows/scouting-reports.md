# ScoutingReports workflow — recruitment scouting talent identification

Route base: `/scouting-reports` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `submitted`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_SCOUTING_REPORTS_INVALID_TRANSITION`.

## Actions

- `scouting-reports.create`
- `scouting-reports.submit`
- `scouting-reports.update`

## Events

`recruit.scouting_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
