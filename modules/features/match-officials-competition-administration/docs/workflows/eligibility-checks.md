# EligibilityChecks workflow — match officials competition administration

Route base: `/eligibility-checks` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `eligible` → `ineligible`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_ELIGIBILITY_CHECKS_INVALID_TRANSITION`.

## Actions

- `eligibility-checks.create`
- `eligibility-checks.update`

## Events

`comp.eligibility_checks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
