# Initiatives workflow — season planning long term strategy

Route base: `/initiatives` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_INITIATIVES_INVALID_TRANSITION`.

## Actions

- `initiatives.create`
- `initiatives.update`

## Events

`season.initiatives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
