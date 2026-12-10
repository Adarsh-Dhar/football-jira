# DisciplinaryCases workflow — staff management human resources

Route base: `/disciplinary-cases` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `hearing` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_DISCIPLINARY_CASES_INVALID_TRANSITION`.

## Actions

- `disciplinary-cases.create`
- `disciplinary-cases.update`

## Events

`hr.disciplinary_cases.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
