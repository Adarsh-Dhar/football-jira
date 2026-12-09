# Attendance Workflow

## Flow

1. Session participants define the expected register.
2. Coach/staff records status per player:
   `present | absent | late | excused`.
3. Corrections update the same row (unique
   `(session_id, player_id)`) with audit trail.
4. Summaries feed reports and development reviews.

## Rules

- Duplicate submission → 409 `ACADEMY_ATTENDANCE_ALREADY_RECORDED`.
- Invalid status → 422 `ACADEMY_ATTENDANCE_INVALID_STATUS`.
- Missing register/session → 404
  `ACADEMY_ATTENDANCE_REGISTER_MISSING` /
  `ACADEMY_TRAINING_SESSION_NOT_FOUND`.
- Attendance changes emit `events/attendance.events.ts` and may
  trigger guardian notifications.
