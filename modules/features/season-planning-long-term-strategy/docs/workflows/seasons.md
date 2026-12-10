# Seasons workflow — season planning long term strategy

Route base: `/seasons` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`planning` → `active` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_SEASONS_INVALID_TRANSITION`.

## Actions

- `seasons.create`
- `seasons.update`

## Events

`season.seasons.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
