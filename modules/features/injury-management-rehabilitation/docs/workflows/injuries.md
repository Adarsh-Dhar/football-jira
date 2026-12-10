# Injuries workflow — injury management rehabilitation

Route base: `/injuries` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`reported` → `assessing` → `rehabilitating` → `modified_training` → `recovered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_INJURIES_INVALID_TRANSITION`.

## Actions

- `injuries.create`
- `injuries.update`

## Events

`injury.injuries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
