# API conventions — communication internal collaboration

All endpoints live under `/modules/communication-internal-collaboration` and require:

- `Authorization: Bearer <token>` — authenticated principal
- `X-Club-Id` (or club claim) — tenant scope; every query is
  filtered by `club_id`
- JSON request/response bodies

See `authentication.md`, `error-responses.md`, `pagination.md` and
`response-format.md` in this directory, and `openapi.yaml` for the
machine-readable spec.
