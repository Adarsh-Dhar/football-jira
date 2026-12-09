# Performance Providers — VEO

- Client: `integrations/performance/veo.client.ts`
- Port: `integrations/performance/ports.ts`
- Env: `VEO_ENVIRONMENT` (uat|production), `VEO_CLIENT_ID`,
  `VEO_USERNAME`, `VEO_PASSWORD`, `VEO_API_BASE_URL`,
  `VEO_TOKEN_URL`.
- Config: `integrationsConfig.veo`.

## Purpose

Sports-science/performance data (GPS, workload) for player
monitoring behind a port so providers can be swapped.
