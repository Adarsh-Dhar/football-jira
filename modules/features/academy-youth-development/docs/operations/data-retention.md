# Data retention and erasure

Academy records concern children, so retention is deliberately
conservative and erasure is a first-class operation.

## Retention classes

| Data | Retention | Basis |
| --- | --- | --- |
| Player profiles, guardians, consents | Life of membership + 7 years | Contractual / child-safety record-keeping |
| Attendance, training, assessment records | Life of membership + 3 years | Development history |
| Safeguarding cases and audit history | 25 years, restricted access | Child-protection obligations; never auto-deleted |
| Contracts and registrations | 7 years after termination | Legal / governing-body rules |
| Notifications, audit logs | 2 years | Operational |
| Documents (uploaded files) | Follows parent record; deleted with it | Storage minimisation |
| `player_availability` | 1 year after last update | Derived cross-module signal |
| `processed_events`, `event_outbox` | 90 days after dispatch | Delivery bookkeeping |

## Rules

- **Safeguarding data is isolated.** Case reads require the
  dedicated `safeguarding.*` permissions; it is excluded from
  general academy dashboards and reports. Case content is never
  copied into notifications, events, or cross-module payloads.
- **Erasure is soft-first.** Player deletion sets status
  `withdrawn`/`erased` and detaches guardian contact details;
  hard deletion of safeguarding and contract records is blocked
  until the retention window expires.
- **Guardian access is scoped.** Guardians only ever see their
  own linked children; consent records prove what they agreed to.
- **Exports before erasure.** On erasure request, export the
  player's records first, then anonymise rather than delete where
  a legal hold applies.

## Scheduled enforcement

Retention is enforced by scheduled jobs (`academy-jobs` category):

- `maintenance.data-retention` — purges `notifications`,
  `processed_events` and `player_availability` rows older than
  their window.
- `maintenance.audit-retention` — purges `audit_logs` older than
  730 days (safeguarding audit entries are retained separately
  for 25 years and are not touched by this job).
- `maintenance.failed-job-cleanup` — purges `event_outbox` rows
  stuck in `failed` for over 30 days.

Both are idempotent deletes bounded by `LIMIT` per run so they
never hold long locks on shared tables.
