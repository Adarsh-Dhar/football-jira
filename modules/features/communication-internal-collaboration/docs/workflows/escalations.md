# Escalations workflow — communication internal collaboration

Route base: `/escalations` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `acknowledged` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_ESCALATIONS_INVALID_TRANSITION`.

## Actions

- `escalations.create`
- `escalations.resolve`
- `escalations.update`

## Events

`comms.escalations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
