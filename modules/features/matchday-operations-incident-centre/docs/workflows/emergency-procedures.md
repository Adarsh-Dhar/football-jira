# EmergencyProcedures workflow — matchday operations incident centre

Route base: `/emergency-procedures` under `/modules/matchday-operations-incident-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MDAY_EMERGENCY_PROCEDURES_INVALID_TRANSITION`.

## Actions

- `emergency-procedures.approve`
- `emergency-procedures.create`
- `emergency-procedures.update`

## Events

`mday.emergency_procedures.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
