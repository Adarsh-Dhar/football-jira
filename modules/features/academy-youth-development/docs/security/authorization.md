# Authorization

## Layers

1. **Authentication** — `authenticate()` produces `req.auth`.
2. **Club context** — `requireClubContext()` resolves
   `req.clubId` from `auth.clubId`/`clubIds`; rejects requests
   without a valid club.
3. **Permission** — `requirePermission()` / `requireAnyPermission()`
   check `policies/permissions.ts` entries on `req.auth.permissions`.
4. **Relationship access** — `requirePlayerAccess()`,
   `requireGuardianAccess()`, `requireGuardianConsent()` verify the
   actor's relationship to the target child.

## Permission catalogue

`policies/permissions.ts` defines `AcademyPermission` values used
by every route. Permissions are namespaced per domain, e.g.
player read/write, attendance record, safeguarding case manage.

## Rules

- Authorization is enforced per-route in `routes/*.routes.ts`;
  controllers assume an authorized, club-scoped request.
- Guardian accounts are limited to their `playerIds` and require
  active consent for sensitive operations.
- Staff permissions do not imply safeguarding access — that is a
  separate restricted boundary (see `safeguarding-access.md`).
