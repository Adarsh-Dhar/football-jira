# Operations

- **Startup wiring**: call `configurePerfSportsScienceAccess()`
  after `configureDatabase()` so middleware audit records
  persist to `perf_audit_logs`.
- **Jobs**: `createPerfSportsScienceJobSystem(
  perfSportsScienceJobHandlers)`; gate with
  `FEATURE_PERF_JOBS` (defaults on in development).
- **Outbox**: `maintenance.outbox-dispatch` drains
  `perf_event_outbox` every minute; `maintenance.outbox-backlog`
  reports pending/failed counts. Failed events retry with
  exponential spacing up to 10 attempts.
- **Env**: see `config/env.ts` (`PERF_API_PREFIX`,
  `FEATURE_PERF_JOBS`, `FEATURE_WORKLOAD_ALERT_EVENTS`).
