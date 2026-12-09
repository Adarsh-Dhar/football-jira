# API Authentication

## Mechanism

All endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

`middleware/authenticate.ts` extracts the token and delegates
verification to a `TokenVerifier` registered at startup via
`configureAuthentication()`. The module never decodes tokens
itself.

## Principal

A verified token produces an `AuthPrincipal` attached to
`req.auth`:

| Field | Meaning |
| ----- | ------- |
| `userId` | Authenticated user (required) |
| `clubId` / `clubIds` | Club scope(s) |
| `roles` | Role names for authorization |
| `permissions` | Fine-grained permissions |
| `guardianId` | Set for guardian accounts |
| `playerIds` | Players a guardian may access |

`requireClubContext()` then resolves `req.clubId` and rejects
requests without a valid club scope.

## Errors

| Condition | Status | Code |
| --------- | ------ | ---- |
| Missing/malformed header | 401 | `unauthorized` |
| Invalid/expired token | 401 | `unauthorized` |
| No club context | 403 | `forbidden` |
| Insufficient permission | 403 | `forbidden` |

Machine-readable Academy codes (`ACADEMY_AUTH_REQUIRED`,
`ACADEMY_INVALID_TOKEN`, `ACADEMY_ACCESS_DENIED`) are emitted by
service-layer errors via `errors/`.

## Public endpoints

Trial applications may be publicly submittable; they use
`publicApplicationRateLimit` and do not require authentication.
See `workflows/trial-workflow.md`.
