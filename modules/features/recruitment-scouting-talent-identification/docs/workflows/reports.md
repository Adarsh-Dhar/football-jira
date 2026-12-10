# Reports workflow — recruitment scouting talent identification

Route base: `/reports` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `submitted`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_REPORTS_INVALID_TRANSITION`.

## Actions

- `reports.create`
- `reports.update`

## Events

`recruit.reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
