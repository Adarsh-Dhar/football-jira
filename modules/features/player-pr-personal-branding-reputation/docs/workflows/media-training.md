# MediaTraining workflow — player pr personal branding reputation

Route base: `/media-training` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `media-training.create`
- `media-training.update`

## Events

`ppr.media_training.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
