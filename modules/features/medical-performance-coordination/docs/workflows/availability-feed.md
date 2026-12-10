# AvailabilityFeed workflow — medical performance coordination

Route base: `/availability-feed` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `applied` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_AVAILABILITY_FEED_INVALID_TRANSITION`.

## Actions

- `availability-feed.create`
- `availability-feed.update`

## Events

`medp.availability_feed.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
