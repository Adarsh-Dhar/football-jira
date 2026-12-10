# Policies workflow — player discipline fines behaviour management

Route base: `/policies` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_POLICIES_INVALID_TRANSITION`.

## Actions

- `policies.approve`
- `policies.create`
- `policies.reject`
- `policies.update`

## Events

`disc.policies.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
