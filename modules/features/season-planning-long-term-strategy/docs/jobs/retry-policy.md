# Retry policy — season planning long term strategy

Failed job runs are retried by the `JobRunner` up to the job's
`maxAttempts` with `retryDelayMs` backoff. Outbox events retry
independently via `next_attempt_at` on `season_event_outbox`.
