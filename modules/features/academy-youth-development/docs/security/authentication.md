# Authentication

See [api/authentication.md](../api/authentication.md) for the
wire-level contract. Security-specific notes:

- Tokens are verified by an injected `TokenVerifier`
  (`middleware/authenticate.ts` → `configureAuthentication()`).
- The module stores **no credentials**; identity lives in the
  host platform's IdP.
- `config/auth.config.ts` holds token/session TTL policy only.
- Failed auth returns 401 with `unauthorized`; expired sessions
  should prompt re-authentication, not silent retry.
- Service accounts/jobs authenticate via the same verifier or a
  dedicated machine principal — never via shared secrets in code.
