# EventTypes workflow — cross department dependency engine

Route base: `/event-types` under `/modules/cross-department-dependency-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEP_EVENT_TYPES_INVALID_TRANSITION`.

## Actions

- `event-types.create`
- `event-types.update`

## Events

`dep.event_types.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
