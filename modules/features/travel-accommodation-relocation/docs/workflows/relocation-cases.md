# RelocationCases workflow — travel accommodation relocation

Route base: `/relocation-cases` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `in_progress` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_RELOCATION_CASES_INVALID_TRANSITION`.

## Actions

- `relocation-cases.create`
- `relocation-cases.update`

## Events

`accom.relocation_cases.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
