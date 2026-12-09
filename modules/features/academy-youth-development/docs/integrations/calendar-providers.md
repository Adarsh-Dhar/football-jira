# Calendar Providers

Sync training sessions and academy events to staff calendars.

## Google Calendar

- Client: `integrations/calendar/google-calendar.client.ts`
- Auth: service account via `integrations/common/google-service-account.ts`
- Env: `GOOGLE_SERVICE_ACCOUNT_EMAIL`,
  `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`,
  `GOOGLE_SERVICE_ACCOUNT_SUBJECT`, `GOOGLE_CALENDAR_ID`
  (default `primary`), `GOOGLE_CLOUD_PROJECT_ID`.

## Microsoft Graph

- Client: `integrations/calendar/microsoft-graph-calendar.client.ts`
- Auth: OAuth via `integrations/common/microsoft-oauth.ts`
- Env: `MICROSOFT_TENANT_ID`, `MICROSOFT_CLIENT_ID`,
  `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_CALENDAR_USER_ID`.

## Behaviour

- Triggered by domain events (`calendar-sync.handler.ts`).
- Sync state tracked in `integration_sync_records` for
  idempotent outbound pushes.
