# MediaAppearances workflow — player pr personal branding reputation

Route base: `/media-appearances` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `attended` → `missed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_MEDIA_APPEARANCES_INVALID_TRANSITION`.

## Actions

- `media-appearances.create`
- `media-appearances.update`

## Events

`ppr.media_appearances.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
