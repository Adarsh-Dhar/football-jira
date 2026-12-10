# Assessments workflow — injury management rehabilitation

Route base: `/assessments` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_ASSESSMENTS_INVALID_TRANSITION`.

## Actions

- `assessments.create`
- `assessments.update`

## Events

`injury.assessments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
