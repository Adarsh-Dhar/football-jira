# PerformanceReviews workflow — staff management human resources

Route base: `/performance-reviews` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `held`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_PERFORMANCE_REVIEWS_INVALID_TRANSITION`.

## Actions

- `performance-reviews.create`
- `performance-reviews.update`

## Events

`hr.performance_reviews.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
