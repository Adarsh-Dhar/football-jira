# Inspections workflow — security safety risk management

Route base: `/inspections` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `passed` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_INSPECTIONS_INVALID_TRANSITION`.

## Actions

- `inspections.create`
- `inspections.update`

## Events

`sec.inspections.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
