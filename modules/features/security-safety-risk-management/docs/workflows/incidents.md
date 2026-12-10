# Incidents workflow — security safety risk management

Route base: `/incidents` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `investigating` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_INCIDENTS_INVALID_TRANSITION`.

## Actions

- `incidents.create`
- `incidents.resolve`
- `incidents.update`

## Events

`sec.incidents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
