# Reviews workflow — season planning long term strategy

Route base: `/reviews` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_REVIEWS_INVALID_TRANSITION`.

## Actions

- `reviews.complete`
- `reviews.create`
- `reviews.update`

## Events

`season.reviews.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
