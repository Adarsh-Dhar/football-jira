# MatchdayCover workflow — medical performance coordination

Route base: `/matchday-cover` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_MATCHDAY_COVER_INVALID_TRANSITION`.

## Actions

- `matchday-cover.create`
- `matchday-cover.update`

## Events

`medp.matchday_cover.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
