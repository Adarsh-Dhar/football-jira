# Environment Setup

## Prerequisites

- Node.js (see `modules/package.json` engines / `.nvmrc` if present)
- npm
- PostgreSQL (once the driver decision lands — see
  `decisions/001-database-choice.md`)

## Steps

```bash
cd modules
npm install
cp features/academy-youth-development/.env.example .env   # or module-level .env
npm run dev        # tsx watch, loads .env if present
npm run typecheck  # tsc --noEmit
npm run build      # tsc → dist/
```

## Environment variables

All variables are declared and validated in
`config/env.ts` (`envSchema`). Categories:

- **Core** — `NODE_ENV`, `PORT`, `DEFAULT_TIME_ZONE`,
  `DATABASE_*`, `CORS_ALLOWED_ORIGINS`, `LOG_*`.
- **Auth** — `AUTH_TOKEN_*` (issuer/audience/TTLs).
- **Integrations** — Atlassian, Postmark, Twilio, Google,
  Microsoft, Firebase, AWS S3, DocuSign, Stripe, Sportmonks, VEO.
- **Runtime** — `INTEGRATION_HTTP_TIMEOUT_MS`,
  `INTEGRATION_HTTP_RETRIES`.
- **Flags** — `FEATURE_ACADEMY_EVENTS`, `FEATURE_CONTRACTS`,
  `FEATURE_SPORTMONKS_SYNC`.

Invalid values fail fast at first `env()` access with a list of
issues. Secrets never live in `config/`.

## Startup wiring (composition root)

The host app must call, once:

- `configureAuthentication(tokenVerifier)`
- `configureAuthorization(permissionChecker)`
- `configureClubAccess(checker)`
- `configurePlayerAccess` / `configureGuardianAccess` /
  `configureConsentService`
- `configureAuditWriter(writer)`
- `configureIdempotencyStore(store)`
- `configureDatabase(factory)` → returns `SqlClient`

Then run `migrations` and `applySeeds()`.
