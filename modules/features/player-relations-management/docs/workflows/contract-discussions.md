# ContractDiscussions workflow — player relations management

Route base: `/contract-discussions` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `held` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_CONTRACT_DISCUSSIONS_INVALID_TRANSITION`.

## Actions

- `contract-discussions.create`
- `contract-discussions.update`

## Events

`rel.contract_discussions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
