# RehabSessions workflow — injury management rehabilitation

Route base: `/rehab-sessions` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `attended` → `missed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_REHAB_SESSIONS_INVALID_TRANSITION`.

## Actions

- `rehab-sessions.create`
- `rehab-sessions.update`

## Events

`injury.rehab_sessions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
