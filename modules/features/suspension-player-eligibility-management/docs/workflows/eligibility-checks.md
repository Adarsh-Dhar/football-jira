# EligibilityChecks workflow — suspension player eligibility management

Route base: `/eligibility-checks` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`eligible` → `ineligible` → `warning`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_ELIGIBILITY_CHECKS_INVALID_TRANSITION`.

## Actions

- `eligibility-checks.create`
- `eligibility-checks.update`

## Events

`elig.eligibility_checks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
