# Failure handling — club events hospitality community engagement

Job failures are logged through the injected `JobLogger` and
recorded in the job run history. Handlers must be idempotent —
the dispatcher may re-run a task after a crash. Maintenance jobs
(`maintenance.*`) report metrics rather than fail loudly so a
single bad row cannot stall the scheduler.
