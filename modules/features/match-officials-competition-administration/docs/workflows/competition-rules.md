# CompetitionRules workflow — match officials competition administration

Route base: `/competition-rules` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `superseded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_COMPETITION_RULES_INVALID_TRANSITION`.

## Actions

- `competition-rules.approve`
- `competition-rules.create`
- `competition-rules.reject`
- `competition-rules.update`

## Events

`comp.competition_rules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
