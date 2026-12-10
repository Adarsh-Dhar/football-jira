# Decisions workflow — tactical strategy decision management

Route base: `/decisions` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `approved` → `rejected` → `superseded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `TACT_DECISIONS_INVALID_TRANSITION`.

## Actions

- `decisions.approve`
- `decisions.create`
- `decisions.reject`
- `decisions.update`

## Events

`tact.decisions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
