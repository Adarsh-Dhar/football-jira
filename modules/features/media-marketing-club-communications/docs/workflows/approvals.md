# Approvals workflow — media marketing club communications

Route base: `/approvals` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_APPROVALS_INVALID_TRANSITION`.

## Actions

- `approvals.approve`
- `approvals.create`
- `approvals.reject`
- `approvals.update`

## Events

`mktg.approvals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
