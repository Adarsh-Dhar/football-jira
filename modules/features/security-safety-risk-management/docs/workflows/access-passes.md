# AccessPasses workflow — security safety risk management

Route base: `/access-passes` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `approved` → `revoked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_ACCESS_PASSES_INVALID_TRANSITION`.

## Actions

- `access-passes.approve`
- `access-passes.create`
- `access-passes.update`

## Events

`sec.access_passes.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
