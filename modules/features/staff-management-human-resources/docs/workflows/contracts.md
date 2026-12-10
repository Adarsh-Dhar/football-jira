# Contracts workflow — staff management human resources

Route base: `/contracts` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_CONTRACTS_INVALID_TRANSITION`.

## Actions

- `contracts.create`
- `contracts.update`

## Events

`hr.contracts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
