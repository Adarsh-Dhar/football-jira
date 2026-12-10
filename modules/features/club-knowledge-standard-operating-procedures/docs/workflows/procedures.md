# Procedures workflow — club knowledge standard operating procedures

Route base: `/procedures` under `/modules/club-knowledge-standard-operating-procedures`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SOP_PROCEDURES_INVALID_TRANSITION`.

## Actions

- `procedures.approve`
- `procedures.create`
- `procedures.reject`
- `procedures.update`

## Events

`sop.procedures.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
