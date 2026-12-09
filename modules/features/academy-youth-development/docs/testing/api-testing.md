# API Testing

## Contract

- `docs/api/openapi.yaml` is the contract — keep it in sync with
  `routes/` + `schemas/` as endpoints are implemented.
- Error shape: `{ error, code, details?, requestId? }`.

## Checklist per endpoint

- Auth required → 401 without token.
- Wrong club → 403/404 (no existence leak).
- Validation → 400 `validation_error` with zod issues.
- Domain failures → correct `ACADEMY_*` code/status.
- Pagination params honoured; `limit` capped at 100.
- Mutations support idempotency keys.
- Safeguarding endpoints reject non-privileged roles.

## Current state

Controllers return 501 `pending()` — API tests should assert
middleware/validation behaviour now and flip to full flows as
services land.
