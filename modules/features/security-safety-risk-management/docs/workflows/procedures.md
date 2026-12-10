# Procedures workflow — security safety risk management

Route base: `/procedures` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_PROCEDURES_INVALID_TRANSITION`.

## Actions

- `procedures.approve`
- `procedures.create`
- `procedures.update`

## Events

`sec.procedures.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
