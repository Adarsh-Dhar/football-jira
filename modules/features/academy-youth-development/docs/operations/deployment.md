# Deployment

## Build

```bash
cd modules
npm run build      # emits dist/
npm start          # node --env-file-if-exists=.env dist/index.js
```

## Checklist

- [ ] `NODE_ENV=production`
- [ ] All required env vars set (validation fails fast otherwise)
- [ ] Database migrated (`database/migrations` applied in order)
- [ ] Reference seeds applied (`applySeeds`)
- [ ] Token verifier + authorization + club access configured
- [ ] `configureDatabase()` registered before first request
- [ ] Feature flags set intentionally (dev defaults are on)
- [ ] Rate limits and CORS origins reviewed
  (`config/security.config.ts`, `rate-limit.config.ts`)
- [ ] Log redaction paths active (`config/logging.config.ts`)
- [ ] Job scheduler started (`createAcademyJobSystem()`)
- [ ] Outbox dispatcher running for event delivery

## Scaling notes

- Module is stateless; scale horizontally behind the host app.
- Job scheduler should run on a single replica or with a
  distributed lock (not yet implemented — track before
  multi-replica deploy).
- Database connection pool sized via `DATABASE_POOL_SIZE`.
