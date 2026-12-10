# Risks workflow — security safety risk management

Route base: `/risks` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `mitigated` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_RISKS_INVALID_TRANSITION`.

## Actions

- `risks.create`
- `risks.update`

## Events

`sec.risks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
