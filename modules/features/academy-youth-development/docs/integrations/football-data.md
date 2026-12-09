# Football Data — Sportmonks

- Client: `integrations/football/sportmonks.client.ts`
- Port: `integrations/football/ports.ts`
- Env: `SPORTMONKS_API_TOKEN`, `SPORTMONKS_BASE_URL`
  (default `https://api.sportmonks.com/v3/football`).
- Config: `integrationsConfig.sportmonks`;
  feature flag `FEATURE_SPORTMONKS_SYNC`.

## Purpose

External competition/fixture data for pathway benchmarking and
reports. Sync records tracked in `integration_sync_records`.
