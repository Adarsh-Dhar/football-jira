# Scheduling — club events hospitality community engagement

`JobScheduler` polls every second and starts each enabled job
when its `intervalMs` has elapsed. Intervals are expressed with
the `SECOND`/`MINUTE`/`HOUR`/`DAY` constants from
`jobs/job.types.ts`. Jobs can be triggered manually via
`jobSystem.runNow(jobId)`.
