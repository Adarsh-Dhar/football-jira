# AuditActions workflow — club ethics conduct compliance

Route base: `/audit-actions` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_AUDIT_ACTIONS_INVALID_TRANSITION`.

## Actions

- `audit-actions.create`
- `audit-actions.update`

## Events

`ethics.audit_actions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
