import { env } from "./env.ts";

/**
 * External provider switches and non-secret configuration.
 * Presence of credentials determines whether a provider is
 * considered configured; `enabled` lets operators disable a
 * provider without removing credentials.
 */
export const integrationsConfig = {
  runtime: {
    httpTimeoutMs:
      env().INTEGRATION_HTTP_TIMEOUT_MS ?? 15_000,
    httpRetries: env().INTEGRATION_HTTP_RETRIES ?? 2,
  },

  atlassian: {
    enabled: true,
    cloudId: env().ATLASSIAN_CLOUD_ID,
    clientId: env().ATLASSIAN_CLIENT_ID,
    redirectUri: env().ATLASSIAN_REDIRECT_URI,
  },

  postmark: {
    enabled: Boolean(env().POSTMARK_SERVER_TOKEN),
    fromEmail: env().POSTMARK_FROM_EMAIL,
    messageStream:
      env().POSTMARK_MESSAGE_STREAM ?? "outbound",
  },

  twilio: {
    enabled: Boolean(env().TWILIO_ACCOUNT_SID),
    fromNumber: env().TWILIO_FROM_NUMBER,
    whatsappFrom: env().TWILIO_WHATSAPP_FROM,
  },

  google: {
    enabled: Boolean(
      env().GOOGLE_SERVICE_ACCOUNT_EMAIL &&
        env().GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
    ),
    projectId: env().GOOGLE_CLOUD_PROJECT_ID,
    calendarId: env().GOOGLE_CALENDAR_ID ?? "primary",
  },

  microsoftGraph: {
    enabled: Boolean(
      env().MICROSOFT_TENANT_ID && env().MICROSOFT_CLIENT_ID,
    ),
    calendarUserId: env().MICROSOFT_CALENDAR_USER_ID,
  },

  firebase: {
    enabled: Boolean(env().FIREBASE_PROJECT_ID),
    projectId: env().FIREBASE_PROJECT_ID,
  },

  docusign: {
    enabled: Boolean(env().DOCUSIGN_ACCOUNT_ID),
    baseUri:
      env().DOCUSIGN_BASE_URI ??
      "https://demo.docusign.net",
    accountId: env().DOCUSIGN_ACCOUNT_ID,
  },

  stripe: {
    enabled: Boolean(env().STRIPE_SECRET_KEY),
  },

  sportmonks: {
    enabled: Boolean(env().SPORTMONKS_API_TOKEN),
    baseUrl:
      env().SPORTMONKS_BASE_URL ??
      "https://api.sportmonks.com/v3/football",
  },

  apiFootball: {
    enabled: Boolean(env().API_FOOTBALL_API_KEY),
    baseUrl:
      env().API_FOOTBALL_BASE_URL ??
      "https://v3.football.api-sports.io",
    cacheTtlSeconds: env().API_FOOTBALL_CACHE_TTL_SECONDS ?? 86_400,
  },

  veo: {
    enabled: Boolean(env().VEO_CLIENT_ID),
    environment: env().VEO_ENVIRONMENT ?? "uat",
    apiBaseUrl:
      env().VEO_API_BASE_URL ??
      "https://api.veo.co.uk/api",
    tokenUrl:
      env().VEO_TOKEN_URL ??
      "https://tokenapiuat.veo.co.uk/oauth2/token",
  },
} as const;

export type IntegrationsConfig = typeof integrationsConfig;
