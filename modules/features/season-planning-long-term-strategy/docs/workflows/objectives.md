# Objectives workflow — season planning long term strategy

Route base: `/objectives` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `achieved` → `missed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_OBJECTIVES_INVALID_TRANSITION`.

## Actions

- `objectives.approve`
- `objectives.create`
- `objectives.update`

## Events

`season.objectives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
