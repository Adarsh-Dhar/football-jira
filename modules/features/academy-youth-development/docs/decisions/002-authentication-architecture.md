# ADR 002 — Authentication Architecture

## Status

**Accepted.**

## Decision

The module does **not** implement its own auth. It consumes an
externally verified identity via an injected `TokenVerifier`:

- `middleware/authenticate.ts` extracts the Bearer token and
  calls `verifier.verify(token)`.
- `configureAuthentication()` registers the verifier at startup.
- The verified `AuthPrincipal` (`userId`, `clubIds`, `roles`,
  `permissions`, `guardianId`, `playerIds`) attaches to `req.auth`.

## Rationale

- The host platform owns identity (SSO/MFA/session policy);
  duplicating it in a feature module creates drift and risk.
- Injection keeps the module testable — tests supply a stub
  verifier.
- Authorization stays module-owned via `policies/permissions.ts`
  and relationship checks.

## Consequences

- Startup fails closed: no verifier → 500 on authenticated
  routes (never silently allows).
- Token format/issuer is the IdP's concern; `config/auth.config.ts`
  holds TTL policy hints only.
