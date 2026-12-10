# Retry policy — recruitment scouting talent identification

Failed job runs are retried by the `JobRunner` up to the job's
`maxAttempts` with `retryDelayMs` backoff. Outbox events retry
independently via `next_attempt_at` on `recruit_event_outbox`.
