# Troubleshooting

## Startup failures

| Symptom | Cause | Fix |
| ------- | ----- | --- |
| `Invalid environment configuration` | Env var missing/malformed | Check `config/env.ts` issues list; fix `.env` |
| `Database is not configured` | `configureDatabase()` not called | Wire composition root (see environment-setup) |
| `Authentication provider is not configured` | `configureAuthentication()` missing | Register TokenVerifier at startup |
| 501 on endpoints | Controller still `pending()` | Expected until services land |

## Request failures

- 401 → token missing/expired; check `Authorization: Bearer`.
- 403 `forbidden` → missing club context or permission; check
  `req.auth.clubIds` and `policies/permissions.ts`.
- 403 `ACADEMY_CONSENT_*` → guardian consent state; check
  `guardian_consents` row.
- 409 `ACADEMY_*_ALREADY_*` / `_CONFLICT` → duplicate or state
  conflict; inspect `details`.
- 502/503 `integration_error` → provider down/auth; check
  `INTEGRATION_HTTP_*` and provider credentials.
- 500 `internal_error` → check logs with `requestId`.

## Jobs

- Job not running → check `enabled` flag and scheduler wiring.
- Repeated failures → inspect `last_error`/attempts; see
  `jobs/failure-handling.md`.

## Data issues

- Missing seed data → run `applySeeds()`; reference data lives in
  `academy_reference_data`.
- Consent not enforced → verify
  `featureFlagsConfig.guardianConsentEnforcement` (always true).
