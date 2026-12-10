# Retry policy — club events hospitality community engagement

Failed job runs are retried by the `JobRunner` up to the job's
`maxAttempts` with `retryDelayMs` backoff. Outbox events retry
independently via `next_attempt_at` on `cevent_event_outbox`.
