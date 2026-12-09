# Integration Setup

## Pattern

Every provider sits behind a port in `integrations/<domain>/`
with a concrete client. `integrations/factory.ts` wires clients;
`integrations/common/` provides shared env parsing, HTTP client,
OAuth helpers and error types (`IntegrationError`).

## Enabling a provider

1. Set credentials in `.env` (see `.env.example`).
2. `integrationsConfig.<provider>.enabled` becomes true when
   required vars are present.
3. `feature-flags.config.ts` can disable sync behaviours
   independently.

## Failure handling

- All provider errors → `IntegrationError` with `provider`,
  `status`, `retryable`.
- HTTP layer maps to 502/503 `integration_error`; never leak
  provider payloads to clients.
- Retry policy: `INTEGRATION_HTTP_TIMEOUT_MS` (15 s default),
  `INTEGRATION_HTTP_RETRIES` (2 default); see
  `jobs/retry-policy.md` for async retries.

## Webhooks

Inbound signatures verified in `integrations/webhooks/` —
see `api/webhooks.md`.
