# Checklists workflow — club knowledge standard operating procedures

Route base: `/checklists` under `/modules/club-knowledge-standard-operating-procedures`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SOP_CHECKLISTS_INVALID_TRANSITION`.

## Actions

- `checklists.create`
- `checklists.update`

## Events

`sop.checklists.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
