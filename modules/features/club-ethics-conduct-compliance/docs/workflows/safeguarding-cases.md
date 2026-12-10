# SafeguardingCases workflow — club ethics conduct compliance

Route base: `/safeguarding-cases` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `triaged` → `open` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_SAFEGUARDING_CASES_INVALID_TRANSITION`.

## Actions

- `safeguarding-cases.create`
- `safeguarding-cases.update`

## Events

`ethics.safeguarding_cases.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
