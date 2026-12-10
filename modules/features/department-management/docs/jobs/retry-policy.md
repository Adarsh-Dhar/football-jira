# Retry policy — department management

Failed job runs are retried by the `JobRunner` up to the job's
`maxAttempts` with `retryDelayMs` backoff. Outbox events retry
independently via `next_attempt_at` on `dept_event_outbox`.
