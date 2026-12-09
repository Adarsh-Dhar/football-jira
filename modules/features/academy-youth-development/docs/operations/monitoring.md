# Monitoring

## Signals

- **HTTP** — status codes, latency, `requestId` correlation.
- **Errors** — `code` field in error responses maps to
  `errors/error-codes.ts`; alert on 5xx rates and
  `ACADEMY_INTEGRATION_*` spikes.
- **Jobs** — per-job success/failure, retry counts, oldest
  pending outbox age.
- **Database** — pool utilisation, slow queries, migration state.
- **Integrations** — provider error rates via `IntegrationError`
  (`provider` field).

## Logging

- `config/logging.config.ts` — level/format, redaction paths.
- Every request carries `requestId` (header or generated).
- Unhandled errors logged with request context before the 500
  response (`middleware/error-handler.ts`).

## Audit

`audit_logs` is the compliance trail — monitor for safeguarding
access anomalies and consent changes.
