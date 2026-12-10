# Troubleshooting — club events hospitality community engagement

- **Events not delivered**: check `cevent_event_outbox` for rows
  stuck in `pending`/`failed`, then `last_error`.
- **Jobs not running**: confirm `MODULES_JOBS_ENABLED` is not
  `false` and `DATABASE_URL` is set.
- **Permission denied**: verify the principal's permission claims
  include the `kit.*`-style strings in
  `security/permissions-matrix.md`.
