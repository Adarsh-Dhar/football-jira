# Monitoring — club knowledge standard operating procedures

- Job runs and failures are logged by the `JobScheduler`/`JobRunner`.
- `maintenance.outbox-backlog` reports pending/failed outbox depth.
- `maintenance.audit-log-review` reports weekly audit volume.
- Errors surface as `<PREFIX>_*` `HttpError` codes in API logs.
