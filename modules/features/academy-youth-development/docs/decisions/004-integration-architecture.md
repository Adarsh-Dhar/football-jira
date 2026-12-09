# ADR 004 — Integration Architecture

## Status

**Accepted.**

## Decision

All external providers sit behind **ports** in
`integrations/<domain>/` with concrete clients and shared
infrastructure in `integrations/common/`:

- `env.ts` — safe env access (`requiredEnv`, `optionalEnv`,
  `numberEnv`, `boolEnv`).
- `http-client.ts` — shared HTTP with timeout/retry
  (`INTEGRATION_HTTP_*`).
- `errors.ts` — `IntegrationError` / `IntegrationNotConfiguredError`.
- `provider-port.ts` — port contract.
- `webhook-security.ts` + `webhooks/` — inbound signature checks.

Provider enablement derives from credential presence
(`integrationsConfig.*.enabled`); feature flags gate behaviours.

## Rationale

- Providers are optional — the module must boot and serve core
  academy functions without any integration configured.
- Ports allow fakes in tests and provider swaps without service
  changes.
- Centralised error type lets `error-handler.ts` map failures
  consistently (502/503 `integration_error`).

## Consequences

- Services depend on ports, not SDKs.
- Missing credentials degrade gracefully rather than crash.
- Webhook endpoints must verify signatures before use.
