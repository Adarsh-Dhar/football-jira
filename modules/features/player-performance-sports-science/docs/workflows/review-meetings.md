# ReviewMeetings workflow — player performance sports science

Route base: `/review-meetings` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_REVIEW_MEETINGS_INVALID_TRANSITION`.

## Actions

- `review-meetings.create`
- `review-meetings.update`

## Events

`perf.review_meetings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
