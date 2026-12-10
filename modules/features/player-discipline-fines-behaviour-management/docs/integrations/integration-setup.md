# Integration setup — player discipline fines behaviour management

This module requires **no external provider integrations**. All
functionality is self-contained: persistence in Postgres, events
via the transactional outbox, scheduling via the in-process job
system.

If future specs add providers (e.g. federation APIs, messaging),
follow the academy module's `integrations/` layout: one directory
per provider with a typed client, config via env vars, a health
check registered in `integrations/health.ts`, and secrets kept
out of the repo.
