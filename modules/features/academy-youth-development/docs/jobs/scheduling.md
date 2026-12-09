# Job Scheduling

## Model

- `JobDefinition.intervalMs` — how often the scheduler checks.
- `runOnStart` — run once at boot (use sparingly).
- `timeoutMs` — per-attempt timeout.
- `enabled` — kill switch per job.

Time constants (`MINUTE`, `HOUR`, `DAY`, `WEEK`) are exported
from `jobs/job.types.ts`.

## Runtime

- `job-scheduler.ts` — periodic tick that enqueues due jobs.
- `job-task-dispatcher.ts` / `job-task-handlers.ts` — route a job
  task to its handler.
- `academy-job-handlers.ts` — module handler wiring.
- `createAcademyJobSystem()` exported from `jobs/index.ts` —
  composition root for the host app.

## Guidance

- Keep handlers idempotent — jobs retry and may overlap.
- Long-running work should chunk and re-enqueue rather than
  exceed `timeoutMs`.
- Disable jobs per environment via `enabled` flags; do not
  comment out registrations.
