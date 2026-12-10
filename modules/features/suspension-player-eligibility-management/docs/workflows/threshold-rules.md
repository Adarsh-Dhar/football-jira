# ThresholdRules workflow — suspension player eligibility management

Route base: `/threshold-rules` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `superseded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_THRESHOLD_RULES_INVALID_TRANSITION`.

## Actions

- `threshold-rules.approve`
- `threshold-rules.create`
- `threshold-rules.reject`
- `threshold-rules.update`

## Events

`elig.threshold_rules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
