# Investigations workflow — club ethics conduct compliance

Route base: `/investigations` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_INVESTIGATIONS_INVALID_TRANSITION`.

## Actions

- `investigations.create`
- `investigations.update`

## Events

`ethics.investigations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
