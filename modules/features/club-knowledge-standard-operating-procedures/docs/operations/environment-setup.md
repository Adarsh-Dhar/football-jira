# Environment setup — club knowledge standard operating procedures

Required env vars (shared platform config):

- `DATABASE_URL` — Postgres connection string (app role)
- `PORT` — HTTP port (default 4000)
- `MODULES_JOBS_ENABLED=false` — disables this module's scheduled
  jobs (used in tests)

No module-specific secrets or provider keys are required.
