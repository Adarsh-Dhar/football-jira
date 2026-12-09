# Consent Workflow

## Consent types

Defined per `consent_type` (e.g. media, medical, travel,
data_processing, trial). Reference values may live in
`academy_reference_data`.

## States

`pending` → `granted` / `rejected` → `withdrawn` / `expired`

## Flow

1. Consent requested (by staff or automatically on enrolment).
2. Guardian approves/declines via `/guardian-consents`.
3. `granted_at` set; optional `expires_at` for time-boxed
   consents (e.g. medical clearance per season).
4. Withdrawal sets `withdrawn_at`; expiry is evaluated against
   `expires_at` (jobs may mark `expired`).

## Enforcement

- `middleware/verify-guardian-consent.ts` checks consent before
  guarded operations; failures → 403 `ACADEMY_CONSENT_REQUIRED`,
  `ACADEMY_CONSENT_EXPIRED` or `ACADEMY_CONSENT_WITHDRAWN`.
- `featureFlagsConfig.guardianConsentEnforcement` is always on.
- Reminders: `notificationsConfig.defaults.consentReminderDaysBeforeExpiry`.
