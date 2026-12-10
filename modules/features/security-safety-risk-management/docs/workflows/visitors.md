# Visitors workflow — security safety risk management

Route base: `/visitors` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`expected` → `checked_in` → `checked_out`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_VISITORS_INVALID_TRANSITION`.

## Actions

- `visitors.create`
- `visitors.update`

## Events

`sec.visitors.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
