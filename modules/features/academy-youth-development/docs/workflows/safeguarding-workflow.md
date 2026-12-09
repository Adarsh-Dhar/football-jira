# Safeguarding Workflow

**Restricted** — see `security/safeguarding-access.md`.

## Flow

1. **Report** — concern raised via `/safeguarding`; `case_reference`
   generated per club.
2. **Triage** — safeguarding officer assigns severity
   (low→critical) and category; status `open`.
3. **Investigation** — status `under_investigation`; actions
   recorded in case timeline (metadata only).
4. **Referral** — external agencies engaged as needed; status
   `referred`.
5. **Closure** — `closed` → `archived` after retention period.

## Rules

- All access audited; `restricted_details` never leaves the
  restricted boundary.
- Case transitions validated → 422
  `ACADEMY_SAFEGUARDING_CASE_TRANSITION_INVALID`.
- Unauthorized access → 403
  `ACADEMY_SAFEGUARDING_ACCESS_DENIED`.
- Club admins have limited visibility; day-to-day handling is
  safeguarding-officer owned.
