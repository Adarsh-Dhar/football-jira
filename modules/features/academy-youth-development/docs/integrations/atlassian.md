# Atlassian Integration

Client: `integrations/atlassian/atlassian.client.ts`
Port: `integrations/atlassian/rovo.port.ts`

## Purpose

Links academy records to Atlassian (Jira/Confluence via Rovo)
for ticketing and knowledge workflows.

## Configuration

| Env var | Purpose |
| ------- | ------- |
| `ATLASSIAN_CLOUD_ID` | Site identifier |
| `ATLASSIAN_ACCESS_TOKEN` / `ATLASSIAN_CLIENT_ID` / `ATLASSIAN_CLIENT_SECRET` | OAuth2 credentials |
| `ATLASSIAN_REDIRECT_URI` | OAuth callback |
| `ATLASSIAN_REFRESH_TOKEN` | Token refresh |

Non-secret settings: `config/integrations.config.ts` →
`atlassian`.

## Notes

- Credentials are read from env at call time via
  `integrations/common/env.ts` helpers.
- Failures surface as `IntegrationError` → 502/503
  `integration_error` responses.
