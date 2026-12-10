# Audits workflow — club ethics conduct compliance

Route base: `/audits` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `in_progress` → `complete`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_AUDITS_INVALID_TRANSITION`.

## Actions

- `audits.create`
- `audits.update`

## Events

`ethics.audits.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
