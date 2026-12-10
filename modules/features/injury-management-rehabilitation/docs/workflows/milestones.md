# Milestones workflow — injury management rehabilitation

Route base: `/milestones` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `achieved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_MILESTONES_INVALID_TRANSITION`.

## Actions

- `milestones.create`
- `milestones.update`

## Events

`injury.milestones.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
