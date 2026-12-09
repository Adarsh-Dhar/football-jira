# Error Responses

## Shape

```json
{ "error": "...", "code": "...", "details": {}, "requestId": "..." }
```

## Code families

Stable codes live in `errors/error-codes.ts` and are prefixed
`ACADEMY_`. Examples:

| Code | HTTP | Meaning |
| ---- | ---- | ------- |
| `ACADEMY_VALIDATION_ERROR` | 400 | Invalid input |
| `ACADEMY_AUTH_REQUIRED` / `ACADEMY_INVALID_TOKEN` | 401 | Auth failures |
| `ACADEMY_ACCESS_DENIED` | 403 | Permission failures |
| `ACADEMY_PLAYER_NOT_FOUND` | 404 | Domain not-found |
| `ACADEMY_PLAYER_ALREADY_EXISTS` | 409 | Duplicate |
| `ACADEMY_CONSENT_REQUIRED` / `_EXPIRED` / `_WITHDRAWN` | 403 | Consent enforcement |
| `ACADEMY_SAFEGUARDING_ACCESS_DENIED` | 403 | Restricted case access |
| `ACADEMY_DOCUMENT_UPLOAD_TOO_LARGE` | 413 | Upload limit |
| `ACADEMY_INTEGRATION_UNAVAILABLE` | 503 | Provider down |
| `ACADEMY_DATABASE_CONSTRAINT_VIOLATION` | 409 | DB constraint |
| `ACADEMY_JOB_EXECUTION_FAILED` | 500 | Background job failure |

## Rules

- Codes are append-only: never rename or reuse.
- `details` may contain identifiers but never secrets or full
  safeguarding/medical content.
- Non-operational errors always surface as `internal_error`;
  internals are logged, not returned.
