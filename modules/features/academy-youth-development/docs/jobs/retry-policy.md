# Job Retry Policy

- `maxAttempts` per `JobDefinition` bounds retries.
- Exceeding it → job marked failed; error
  `ACADEMY_JOB_RETRY_LIMIT_EXCEEDED` (500).
- Transient failures (provider 5xx, network) should set
  `retryable` semantics in the handler so the runner backs off.
- Permanent failures (invalid payload) →
  `ACADEMY_JOB_INVALID_PAYLOAD`; do not retry.
- Integration retries additionally honour
  `INTEGRATION_HTTP_RETRIES` at the HTTP client layer.

## Backoff

Exponential backoff is applied by `utils/async/retry.utils.ts`;
jobs should use it for external calls rather than tight loops.

## Visibility

Failed jobs remain queryable for `maintenance.failed-job-cleanup`
and operator inspection via `job-registry.ts` state.
