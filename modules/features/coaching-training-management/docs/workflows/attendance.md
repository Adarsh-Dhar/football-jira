# Attendance workflow — coaching training management

Route base: `/attendance` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`expected` → `present` → `absent` → `late` → `excused`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_ATTENDANCE_INVALID_TRANSITION`.

## Actions

- `attendance.create`
- `attendance.update`

## Events

`coach.attendance.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
