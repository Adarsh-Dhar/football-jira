# TrainingCourses workflow — club ethics conduct compliance

Route base: `/training-courses` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_TRAINING_COURSES_INVALID_TRANSITION`.

## Actions

- `training-courses.create`
- `training-courses.update`

## Events

`ethics.training_courses.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
