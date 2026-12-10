# Declarations workflow — club ethics conduct compliance

Route base: `/declarations` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`submitted` → `under_review` → `cleared` → `escalated`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_DECLARATIONS_INVALID_TRANSITION`.

## Actions

- `declarations.create`
- `declarations.update`

## Events

`ethics.declarations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
