import { z } from "zod";

/**
 * Central environment schema for the Academy backend.
 *
 * Every variable in .env.example is declared here so startup
 * fails fast on malformed values instead of surfacing them
 * deep inside a request. Secrets stay in the environment -
 * this file only validates shape, never stores real values.
 */
const optionalNonEmpty = z.string().trim().min(1).optional();

const boolish = z
  .enum(["true", "false", "1", "0", "yes", "no", "on", "off"])
  .optional()
  .transform((value) =>
    value === undefined
      ? undefined
      : ["true", "1", "yes", "on"].includes(value.toLowerCase()),
  );

const port = z.coerce.number().int().min(1).max(65535);
const positiveInt = z.coerce.number().int().positive();
const url = z.url();

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: port.optional(),
  DEFAULT_TIME_ZONE: z.string().min(1).default("UTC"),

  DATABASE_URL: optionalNonEmpty,
  DATABASE_POOL_SIZE: positiveInt.optional(),
  DATABASE_CONNECTION_TIMEOUT_MS: positiveInt.optional(),
  DATABASE_SSL: boolish,

  ACADEMY_API_PREFIX: z.string().min(1).optional(),

  // Auth
  AUTH_TOKEN_ISSUER: optionalNonEmpty,
  AUTH_TOKEN_AUDIENCE: optionalNonEmpty,
  AUTH_ACCESS_TOKEN_TTL_SECONDS: positiveInt.optional(),
  AUTH_SESSION_TTL_SECONDS: positiveInt.optional(),

  // Atlassian
  ATLASSIAN_CLOUD_ID: optionalNonEmpty,
  ATLASSIAN_ACCESS_TOKEN: optionalNonEmpty,
  ATLASSIAN_CLIENT_ID: optionalNonEmpty,
  ATLASSIAN_CLIENT_SECRET: optionalNonEmpty,
  ATLASSIAN_REDIRECT_URI: optionalNonEmpty,
  ATLASSIAN_REFRESH_TOKEN: optionalNonEmpty,

  // Postmark
  POSTMARK_SERVER_TOKEN: optionalNonEmpty,
  POSTMARK_FROM_EMAIL: z.email().optional().or(z.literal("")),
  POSTMARK_MESSAGE_STREAM: optionalNonEmpty,

  // Twilio
  TWILIO_ACCOUNT_SID: optionalNonEmpty,
  TWILIO_AUTH_TOKEN: optionalNonEmpty,
  TWILIO_FROM_NUMBER: optionalNonEmpty,
  TWILIO_WHATSAPP_FROM: optionalNonEmpty,

  // Google
  GOOGLE_SERVICE_ACCOUNT_EMAIL: optionalNonEmpty,
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: optionalNonEmpty,
  GOOGLE_SERVICE_ACCOUNT_SUBJECT: optionalNonEmpty,
  GOOGLE_CALENDAR_ID: optionalNonEmpty,
  GOOGLE_MAPS_API_KEY: optionalNonEmpty,
  GOOGLE_CLOUD_PROJECT_ID: optionalNonEmpty,

  // Microsoft Graph
  MICROSOFT_TENANT_ID: optionalNonEmpty,
  MICROSOFT_CLIENT_ID: optionalNonEmpty,
  MICROSOFT_CLIENT_SECRET: optionalNonEmpty,
  MICROSOFT_CALENDAR_USER_ID: optionalNonEmpty,

  // Firebase
  FIREBASE_PROJECT_ID: optionalNonEmpty,

  // AWS S3
  AWS_REGION: optionalNonEmpty,
  AWS_S3_BUCKET: optionalNonEmpty,
  AWS_ACCESS_KEY_ID: optionalNonEmpty,
  AWS_SECRET_ACCESS_KEY: optionalNonEmpty,
  AWS_SESSION_TOKEN: optionalNonEmpty,
  AWS_S3_ENDPOINT: optionalNonEmpty,
  AWS_S3_FORCE_PATH_STYLE: boolish,

  // DocuSign
  DOCUSIGN_BASE_URI: url.optional().or(z.literal("")),
  DOCUSIGN_ACCOUNT_ID: optionalNonEmpty,
  DOCUSIGN_ACCESS_TOKEN: optionalNonEmpty,

  // Stripe
  STRIPE_SECRET_KEY: optionalNonEmpty,
  STRIPE_WEBHOOK_SECRET: optionalNonEmpty,

  // Sportmonks
  SPORTMONKS_API_TOKEN: optionalNonEmpty,
  SPORTMONKS_BASE_URL: url.optional().or(z.literal("")),

  // API-Football (api-sports.io) - external player discovery for
  // SCOUT DESK recruitment. Optional: the provider reports an
  // explicit unavailable state when no key is configured.
  API_FOOTBALL_API_KEY: optionalNonEmpty,
  API_FOOTBALL_BASE_URL: url.optional().or(z.literal("")),
  API_FOOTBALL_CACHE_TTL_SECONDS: positiveInt.optional(),

  // VEO
  VEO_ENVIRONMENT: z.enum(["uat", "production"]).optional(),
  VEO_CLIENT_ID: optionalNonEmpty,
  VEO_USERNAME: optionalNonEmpty,
  VEO_PASSWORD: optionalNonEmpty,
  VEO_API_BASE_URL: url.optional().or(z.literal("")),
  VEO_TOKEN_URL: url.optional().or(z.literal("")),

  // Integration runtime
  INTEGRATION_HTTP_TIMEOUT_MS: positiveInt.optional(),
  INTEGRATION_HTTP_RETRIES: z.coerce.number().int().min(0).optional(),

  // Logging
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .optional(),
  LOG_FORMAT: z.enum(["json", "pretty"]).optional(),

  // Security
  CORS_ALLOWED_ORIGINS: optionalNonEmpty,
  TRUST_PROXY: boolish,

  // Feature flags
  FEATURE_ACADEMY_EVENTS: boolish,
  FEATURE_CONTRACTS: boolish,
  FEATURE_SPORTMONKS_SYNC: boolish,
});

export type AcademyEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): AcademyEnv {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid environment configuration:\n${issues}`,
    );
  }

  return result.data;
}

let cached: AcademyEnv | null = null;

/**
 * Parsed environment, validated once per process. Imported by
 * config modules; call parseEnv() directly in tests.
 */
export function env(): AcademyEnv {
  cached ??= parseEnv();
  return cached;
}
