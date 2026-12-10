# Formations workflow — tactical strategy decision management

Route base: `/formations` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `TACT_FORMATIONS_INVALID_TRANSITION`.

## Actions

- `formations.create`
- `formations.update`

## Events

`tact.formations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
