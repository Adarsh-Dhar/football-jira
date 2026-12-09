# Trial Workflow

## Flow

1. **Apply** — public or guardian-submitted application
   (`applicant_*` fields; rate-limited via
   `publicApplicationRateLimit`).
2. **Screen** — staff reviews; duplicate applications for the
   same child/email are rejected (409
   `ACADEMY_TRIAL_DUPLICATE_APPLICATION`).
3. **Invite** — status `invited`, `scheduled_at` set; calendar
   invites via integration handlers.
4. **Assess** — coaches submit `trial_feedback` (scores +
   notes + recommendation).
5. **Outcome** — status `offered` | `rejected` | `withdrawn`;
   outcome notes recorded; offers may feed registration.

## Rules

- Missing feedback blocks outcome → 422
  `ACADEMY_TRIAL_MISSING_FEEDBACK`.
- Successful trials link `player_id`/`guardian_id` when the
  applicant becomes an academy player.
